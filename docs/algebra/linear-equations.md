---
order: 1
---

# Solving linear equations

A linear equation contains an unknown raised only to the first power. The goal is to isolate the unknown on one side of the equals sign.

## The balancing principle

Whatever you do to one side of an equation, do to the other side. Adding, subtracting, multiplying, or dividing both sides by the same non-zero value keeps the equation true.

```mermaid
flowchart TD
  A[Start with the equation] --> B{Are there fractions?}
  B -- Yes --> C[Multiply both sides by the common denominator]
  B -- No --> D[Simplify both sides]
  C --> D
  D --> E[Move variable terms to one side]
  E --> F[Move constants to the other side]
  F --> G[Divide by the coefficient]
  G --> H[Substitute the answer back]
```

## Worked example

Solve `3x + 5 = 20`.

```text
3x + 5 = 20
3x = 20 − 5
3x = 15
x = 15 ÷ 3
x = 5
```

Check the answer by substituting `x = 5` into the original equation:

```text
3(5) + 5 = 15 + 5 = 20
```

## When the variable appears on both sides

Solve `5x − 4 = 2x + 11`.

```text
5x − 4 = 2x + 11
5x − 2x = 11 + 4
3x = 15
x = 5
```

## Equations with fractions

Solve `x/2 + 1/3 = 2`.

Multiply every term by `6`, the least common multiple of `2` and `3`:

```text
3x + 2 = 12
3x = 10
x = 10/3
```

> A quick review of [fractions](../arithmetic/fractions.md) can make this step much faster.

## Special cases

| Situation | Example | Result |
| --- | --- | --- |
| One solution | `2x = 6` | `x = 3` |
| No solution | `x + 1 = x + 2` | `1 = 2`, which is false |
| Infinitely many solutions | `2(x + 1) = 2x + 2` | Always true |

Once the unknown is squared, the method changes. Continue with [quadratic equations](quadratic-equations.md).
