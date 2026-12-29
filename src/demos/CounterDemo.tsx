import { useState } from 'react'
import './CounterDemo.css'

export default function CounterDemo() {
  const [count, setCount] = useState(0)

  return (
    <div className="counter-demo">
      <p className="counter-demo-label">
        Count: <strong>{count}</strong>
      </p>
      <div className="counter-demo-actions">
        <button type="button" onClick={() => setCount((value) => value - 1)}>
          Decrement
        </button>
        <button type="button" onClick={() => setCount(0)}>
          Reset
        </button>
        <button type="button" onClick={() => setCount((value) => value + 1)}>
          Increment
        </button>
      </div>
    </div>
  )
}
