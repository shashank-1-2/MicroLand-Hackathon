package com.medisaathi.app;

import android.content.Intent;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Opens Android notification settings so the user can turn on sound and
 * "Override Do Not Disturb" for the reminder channel (PLAN §8.2.8).
 */
@CapacitorPlugin(name = "ReminderSettings")
public class ReminderSettingsPlugin extends Plugin {

    @PluginMethod
    public void open(PluginCall call) {
        String channelId = call.getString("channelId");
        String pkg = getContext().getPackageName();
        Intent intent;
        boolean channel = channelId != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O;
        if (channel) {
            intent = new Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS);
            intent.putExtra(Settings.EXTRA_APP_PACKAGE, pkg);
            intent.putExtra(Settings.EXTRA_CHANNEL_ID, channelId);
        } else {
            intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
            intent.putExtra(Settings.EXTRA_APP_PACKAGE, pkg);
        }
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            getContext().startActivity(intent);
        } catch (Exception e) {
            // Channel screen missing on some OEM builds: fall back to the app's notification settings.
            Intent fallback = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
            fallback.putExtra(Settings.EXTRA_APP_PACKAGE, pkg);
            fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            try {
                getContext().startActivity(fallback);
                channel = false;
            } catch (Exception e2) {
                call.reject("Could not open notification settings");
                return;
            }
        }
        JSObject ret = new JSObject();
        ret.put("channel", channel);
        call.resolve(ret);
    }
}
