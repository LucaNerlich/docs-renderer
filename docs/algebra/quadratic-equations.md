---
order: 2
description: Three ways to solve equations where the unknown is squared, including the quadratic formula.
---

# Solving quadratic equations

A quadratic equation has the form `ax² + bx + c = 0`, where `a` is not zero. There are three common approaches:

1. **Factorising** when the expression splits into brackets.
2. **Completing the square** to turn it into a perfect square.
3. **The quadratic formula** when factoring is difficult or impossible.

## The quadratic formula

For `ax² + bx + c = 0`:

```text
x = (−b ± √(b² − 4ac)) / 2a
```

The expression under the square root is called the **discriminant**, `b² − 4ac`. It tells you how many real solutions to expect.

| Discriminant | Meaning | Example |
| --- | --- | --- |
| `b² − 4ac > 0` | Two different real solutions | `x² − 5x + 6 = 0` |
| `b² − 4ac = 0` | One repeated real solution | `x² − 4x + 4 = 0` |
| `b² − 4ac < 0` | No real solutions | `x² + 1 = 0` |

```mermaid
flowchart LR
  A[Write in the form ax² + bx + c = 0] --> B[Calculate b² − 4ac]
  B --> C{Is the discriminant positive, zero, or negative?}
  C -- Positive --> D[Two real solutions]
  C -- Zero --> E[One repeated solution]
  C -- Negative --> F[No real solutions]
  D --> G[Apply the quadratic formula]
  E --> G
  F --> H[The solutions are complex]
```

## Factorising first

Solve `x² − 5x + 6 = 0`.

Look for two numbers that multiply to `6` and add to `−5`. Those numbers are `−2` and `−3`.

```text
x² − 5x + 6 = 0
(x − 2)(x − 3) = 0
x = 2 or x = 3
```

## Using the formula

Solve `2x² + 3x − 2 = 0`. Here `a = 2`, `b = 3`, and `c = −2`.

```text
x = (−3 ± √(3² − 4 × 2 × −2)) / (2 × 2)
x = (−3 ± √(9 + 16)) / 4
x = (−3 ± √25) / 4
x = (−3 ± 5) / 4
```

So `x = 2/4 = 1/2` or `x = −8/4 = −2`.

Both answers can be checked by substituting them back into the original equation.

> The quadratic formula works even when factorising is not obvious. It is slower, but it never depends on spotting a pattern.

If you are still comfortable with moving terms from one side to the other, review [linear equations](linear-equations.md) before practising these.
