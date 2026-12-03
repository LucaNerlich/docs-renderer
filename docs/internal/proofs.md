# Proof sketches

This folder is hidden from the sidebar, but the pages still build and can be reached by URL. That makes it a good place for notes that are useful but not part of the main reading order.

## Why division by zero is undefined

Suppose `1/0 = x` for some number `x`. Multiplying both sides by `0` would give `1 = 0 × x`, so `1 = 0`, which is false. No number can satisfy the equation, so division by zero has no defined result.

## Why a fraction times its reciprocal is one

For any non-zero `a` and `b`:

```text
a/b × b/a = (a × b)/(b × a) = ab/ab = 1
```

The denominator is non-zero precisely because both `a` and `b` are non-zero.

## Why the discriminant decides the number of solutions

The quadratic formula is:

```text
x = (−b ± √D) / 2a, where D = b² − 4ac
```

- If `D > 0`, the square root is a positive real number, so the `±` produces two different values.
- If `D = 0`, the `±` adds and subtracts zero, producing one repeated value.
- If `D < 0`, no real number squares to a negative number, so there are no real solutions.

Return to [quadratic equations](../algebra/quadratic-equations.md).
