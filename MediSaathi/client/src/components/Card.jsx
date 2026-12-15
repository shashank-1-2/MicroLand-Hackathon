/** Surface container: surface + 2 dp outline-soft edge + radius-lg. */
export function Card({ as: Tag = 'section', className = '', children, ...rest }) {
  return (
    <Tag className={`ms-card ${className}`} {...rest}>
      {children}
    </Tag>
  );
}
