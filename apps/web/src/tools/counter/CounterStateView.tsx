export function CounterStateView({ state }: { state: number }) {
  return (
    <div className="lab-state-view">
      <p>Giá trị bộ đếm</p>
      <strong>{state}</strong>
      <meter
        min={0}
        max={99}
        value={state}
        aria-label="Giá trị trên thang 0 đến 99"
      />
      <div className="lab-state-scale" aria-hidden="true">
        <span>0 · Tối thiểu</span>
        <span>99 · Tối đa</span>
      </div>
    </div>
  );
}
