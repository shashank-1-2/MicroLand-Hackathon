#!/usr/bin/env bash
# Create / inspect the MediSaathi API on Render through the Render REST API.
# Secrets are read from local, gitignored files and sent only to api.render.com;
# nothing secret is printed.
#
#   bash MediSaathi/scripts/render-deploy.sh create   # create the service if missing (idempotent)
#   bash MediSaathi/scripts/render-deploy.sh status   # service URL + latest deploy status
#   bash MediSaathi/scripts/render-deploy.sh deploy   # trigger a new deploy of main
#   bash MediSaathi/scripts/render-deploy.sh secrets  # re-upload env vars + secret file
#
# Inputs:
#   ~/.config/render-api-key                  Render API key
#   MediSaathi/server/.env                    GEMINI_API_KEY, FIREBASE_PROJECT_ID (+ optional model names)
#   MediSaathi/server/.env.render.local       JOBS_SECRET for production (+ optional FRONTEND_URL = your Vercel URL)
#   MediSaathi/server/service-account.json    Firebase admin credentials (secret file)
set -euo pipefail
cd "$(dirname "$0")/.."
exec python3 -I - "$@" <<'PY'
import json, os, sys, urllib.request, urllib.error

CMD = sys.argv[1] if len(sys.argv) > 1 else 'status'
API = 'https://api.render.com/v1'
NAME = 'medisaathi-api'
REPO = 'https://github.com/shashank-1-2/MicroLand-Hackathon'
KEY = open(os.path.expanduser('~/.config/render-api-key')).read().strip()

def dotenv(path):
    out = {}
    for line in open(path):
        line = line.strip()
        if line and not line.startswith('#') and '=' in line:
            k, v = line.split('=', 1)
            out[k.strip()] = v.strip()
    return out

def call(method, path, body=None):
    req = urllib.request.Request(API + path, method=method,
        data=None if body is None else json.dumps(body).encode(),
        headers={'Authorization': f'Bearer {KEY}', 'Accept': 'application/json',
                 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            raw = r.read()
            return json.loads(raw) if raw else None
    except urllib.error.HTTPError as e:
        # Render error bodies are messages, never our secrets.
        sys.exit(f'Render API {method} {path} -> {e.code}: {e.read().decode()[:400]}')

def env_vars():
    local = dotenv('server/.env')
    prod = dotenv('server/.env.render.local')
    v = {
        'NODE_ENV': 'production',
        'FIREBASE_PROJECT_ID': local['FIREBASE_PROJECT_ID'],  # your own Firebase project, from server/.env
        'GOOGLE_APPLICATION_CREDENTIALS': '/etc/secrets/service-account.json',
        'CORS_ORIGINS': ','.join(['https://localhost,capacitor://localhost,http://localhost,http://localhost:5173'] + ([prod['FRONTEND_URL']] if prod.get('FRONTEND_URL') else [])),  # FRONTEND_URL = your Vercel URL, set in .env.render.local
        'GEMINI_API_KEY': local['GEMINI_API_KEY'],
        'JOBS_SECRET': prod['JOBS_SECRET'],
    }
    for k in ('GEMINI_MODEL', 'GEMINI_FALLBACK_MODEL'):
        if local.get(k):
            v[k] = local[k]
    return [{'key': k, 'value': val} for k, val in v.items()]

def secret_files():
    return [{'name': 'service-account.json', 'content': open('server/service-account.json').read()}]

def find_service():
    for item in call('GET', f'/services?name={NAME}&limit=20') or []:
        s = item.get('service', item)
        if s.get('name') == NAME:
            return s
    return None

def show(s):
    url = (s.get('serviceDetails') or {}).get('url')
    deploys = call('GET', f"/services/{s['id']}/deploys?limit=1") or []
    d = deploys[0].get('deploy', deploys[0]) if deploys else {}
    print(json.dumps({'id': s['id'], 'url': url, 'suspended': s.get('suspended'),
                      'deploy': d.get('status'), 'commit': (d.get('commit') or {}).get('id', '')[:7]}))

if CMD == 'create':
    s = find_service()
    if s:
        print('service already exists'); show(s); sys.exit()
    owners = call('GET', '/owners?limit=20')
    owner = owners[0].get('owner', owners[0])
    body = {
        'type': 'web_service', 'name': NAME, 'ownerId': owner['id'],
        'repo': REPO, 'branch': 'main', 'rootDir': 'MediSaathi', 'autoDeploy': 'yes',
        'envVars': env_vars(), 'secretFiles': secret_files(),
        'serviceDetails': {
            'runtime': 'docker', 'plan': 'free', 'region': 'singapore',
            'healthCheckPath': '/health',
            'envSpecificDetails': {'dockerfilePath': './Dockerfile', 'dockerContext': '.'},
        },
    }
    r = call('POST', '/services', body)
    show(r.get('service', r))
elif CMD == 'secrets':
    s = find_service() or sys.exit('service not found; run create first')
    call('PUT', f"/services/{s['id']}/env-vars", env_vars())
    for f in secret_files():
        call('PUT', f"/services/{s['id']}/secret-files/{f['name']}", {'content': f['content']})
    print('env vars + secret file updated (takes effect on next deploy)')
elif CMD == 'cors':
    # Update only CORS_ORIGINS (not secret) from env_vars().
    s = find_service() or sys.exit('service not found; run create first')
    v = next(e['value'] for e in env_vars() if e['key'] == 'CORS_ORIGINS')
    call('PUT', f"/services/{s['id']}/env-vars/CORS_ORIGINS", {'value': v})
    print('CORS_ORIGINS =', v)
elif CMD == 'deploy':
    s = find_service() or sys.exit('service not found; run create first')
    d = call('POST', f"/services/{s['id']}/deploys", {})
    print(json.dumps({'deploy': d.get('id'), 'status': d.get('status')}))
elif CMD == 'logs':
    # Recent HTTP requests: method, path (query dropped: it can hold medicine names), status.
    s = find_service() or sys.exit('service not found')
    import datetime
    since = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(minutes=15)).strftime('%Y-%m-%dT%H:%M:%SZ')
    r = call('GET', f"/logs?ownerId={s['ownerId']}&resource={s['id']}&type=request&startTime={since}&direction=backward&limit=100") or {}
    for entry in sorted(r.get('logs', []), key=lambda e: e.get('timestamp', '')):
        labels = {l['name']: l['value'] for l in entry.get('labels', [])}
        path = labels.get('path', '').split('?')[0]
        if path and path != '/health':
            print(entry.get('timestamp', '')[:19], labels.get('method'), path, labels.get('statusCode'))
elif CMD == 'status':
    s = find_service() or sys.exit('service not found')
    show(s)
else:
    sys.exit(f'unknown command: {CMD}')
PY
