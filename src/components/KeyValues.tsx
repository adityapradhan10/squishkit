/** Short facts as name–value lines ("Length  0:12.0"). */
export function KeyValues({ rows }: { rows: readonly (readonly [name: string, value: string])[] }) {
  return (
    <dl className="kv kv-facts">
      {rows.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
