<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/brand-en-dark.svg"><img src="../assets/brand-en-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# A lighter assistant: rounded with care

[Version française](../fr/docs/guided-4bit.md) · [Back to SilkMTP](../README.md)

**In one sentence.** The assistant's numbers are rounded to take less room, and each rounding error is made up for by the next numbers: 0.61 point of accuracy recovered at the same size.

## The problem

The assistant is read again for every guess, so it has to be small. We store each of its numbers in 4 bits, which leaves only 16 possible values. Moving each number to the nearest value is quick, but it erases part of what the [training](retrained-head.md) taught, because those corrections are very fine. On validation, plain rounding lost 0.76 point [0.65; 0.88].

## The idea

Do not round each number alone. Round one, look at the error, and let the next ones make up for it.

**A toy example.** Two numbers, 0.4 and 0.4, have to be added up. The right result is 0.8. Only whole numbers are allowed.

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../assets/rounding-en-dark.svg"><img src="../assets/rounding-en-light.svg" alt="Toy example: 0.4 + 0.4 = 0.8, only whole numbers allowed. Plain rounding: result 0, error 0.8. Guided rounding passes the first error on to the second number: result 1, error 0.2." width="520"></picture>
</p>

Plain rounding gives 0, an error of 0.8. Guided rounding passes the first error on to the second number and gives 1, an error of 0.2.

Each number taken alone is not better placed. The *result* is.

## How it works

1. Record what really passes through the assistant, on 300 answers from its lessons.
2. Round column after column.
3. After each column, spread its error over the columns still to come. What is used most is protected first.
4. Write the file in the usual 4-bit format.

This applies to the 14 matrices touched by the training. The large table of the vocabulary is also in 4 bits, with plain rounding. The file format and the amount of reading do not change, so the engine needs no modification.

## The measured gain

Accuracy of the first guess, on recorded text:

| | result |
|---|---|
| guided against plain rounding, test | **+0.61 point** [+0.51; +0.72] |
| loss left on the 14 matrices, validation | 0.015 point [−0.034; +0.065], not distinguishable from zero |
| whole 4-bit assistant against the unrounded one, test | −0.18 point [−0.25; −0.12] |

The finished file weighs 1.36 GB, SilkHead included. The effect on speed was not timed separately.

## Turn it on

Nothing to do: the file we provide is already rounded this way.

## Do it for another model

1. Start from the trained assistant, before any rounding.
2. Record what passes through it on a few hundred answers from the **lessons**, never from the test.
3. Round, then compare three versions on new text: unrounded, plain 4-bit, guided 4-bit.
4. Look at each language and each type of text, not only the average.

The whole chain runs in about 21 minutes on 4 processor threads.

## Where the idea comes from

This is the principle of [GPTQ](https://arxiv.org/abs/2210.17323) (Frantar et al., 2022), applied here to an MTP head.

---

[← A better trained assistant](retrained-head.md) · [Home](../README.md) · [An assistant that hesitates like the model →](sampled-drafts.md)
