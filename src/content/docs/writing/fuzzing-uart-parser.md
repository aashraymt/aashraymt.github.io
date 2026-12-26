---
title: "libFuzzer vs AFL++ on the same parser"
description: "Ten trials each on a C parser I wrote. libFuzzer never triggered the stack overflow and AFL++ always did, so I ran ablations to find out why."
kind: writeup
category: "Fuzzing"
tags: [fuzzing, binary, writeup]
date: 2026-11-28
limit: "One small target, one build, and 10-minute trials. It is not a general claim about either fuzzer."
repo: https://github.com/aashraymt/vuln-firmware-lab
status: published
source: repo
---

<div class="callout info">

TL;DR: I planted four memory bugs in a C command parser and ran libFuzzer (fork mode) and AFL++ against it, 10 trials of 10 minutes each. Both triggered three of the bugs in every trial. AFL++ also triggered the stack overflow in 10 of 10. libFuzzer triggered it in 0 of 10. On this target the cause was libFuzzer's input length limit, which starts over in every fork-mode job. With that rule turned off, libFuzzer triggered the bug in 4 of 4 trials.

</div>

| | |
|---|---|
| Category | Fuzzing |
| Platform | Personal lab, x86 Linux |
| Tools | libFuzzer, AFL++, ASan, UBSan, clang 17 |
| Mapping | CWE-121, CWE-190, CWE-787, CWE-193, CWE-134 |

## The question

The target is the parser from [Fuzzing and Exploiting a UART Command Parser](/projects/uart-command-parser/). In my early runs libFuzzer kept finding three of the four bugs and never the stack overflow, while AFL++ found all four.

One run of each fuzzer cannot separate "slower" from "never", or a real difference from luck. So I ran it again as an experiment: matched setups, repeated trials, bugs counted against ground truth, a statistical test, and ablations before claiming a cause.

## Setup

| Parameter | Both fuzzers |
|---|---|
| Compiler | clang 17.0.6 (`afl-clang-fast` built on LLVM 17), `-g -O1` |
| Sanitizers | ASan and UBSan |
| Entry point | `fw_feed()`, through a thin harness |
| Seeds | The same 10 files, a fresh copy per trial |
| Dictionary | The same file |
| Maximum input | 4096 bytes |
| Budget | 600 seconds per trial, one pinned core |

Some differences remain:

- libFuzzer ran in fork mode, so a crash does not end the campaign. AFL++ ran in persistent mode.
- libFuzzer traces comparisons. AFL++ ran without CmpLog, which would have given it something similar.
- AFL++'s times include about 2 seconds of start-up calibration.

## Counting bugs, not crash files

Raw crash counts do not compare. libFuzzer saved a median of 19,490 crash files per trial and AFL++ saved 29, because they have different rules for what to keep.

I added a small oracle that wraps the four handlers and records the first input that meets each bug's exact trigger condition. For the stack overflow, that is an argument of 64 bytes or more reaching the `strcpy`. The idea comes from the Magma benchmark. The oracle is compiled without coverage instrumentation, so the fuzzers cannot see it.

That gives two separate measures: **triggered**, meaning the condition was met, and **saved**, meaning the fuzzer kept a crash file that reproduces the bug.

## Results

| Bug | libFuzzer triggered | AFL++ triggered | libFuzzer saved | AFL++ saved |
|---|---|---|---|---|
| Stack overflow | 0/10 | 10/10 | 0/10 | 6/10 |
| Integer into heap overflow | 10/10 | 10/10 | 10/10 | 10/10 |
| Off by one | 10/10 | 10/10 | 10/10 | 10/10 |
| Format string | 10/10 | 10/10 | 10/10 | 3/10 |

AFL++ triggered the stack overflow at a median of 2.7 seconds. The difference on that bug is significant (Fisher's exact test, p = 1.1e-5, or 4.3e-5 after Holm correction across the four bugs).

The saved columns surprised me. AFL++ triggered the stack overflow in every trial and kept a reproducing file in only 6. It drops crashes that add no new edge, and this overflow happens inside the sanitizer's `strcpy` wrapper, which has no edges of its own. For the format string, part of the gap is expected, since a conversion like `%x` meets the trigger condition without crashing.

## Why libFuzzer missed it

There is no branch guarding the stack overflow. The input only has to be long: a 69-byte line, when the longest seed is 46 bytes. Going from 46 to 69 bytes earns no new coverage along the way.

By default libFuzzer limits mutation length to its largest corpus input, and raises the limit only after a run of executions with no new coverage (`-len_control`, default 100). Getting from 46 to 69 bytes takes about 2,600 of those quiet executions. In one long-running process that would take a second or two.

In fork mode each job is a new process, so the count starts over. Jobs here were short: across 209,018 of them, the median ran 33 executions before a crash ended it, and 99.9% ran fewer than 2,600. In every sample of every trial, the largest input in libFuzzer's corpus was exactly 46 bytes.

Most of those job-ending crashes were not even bugs I planted. Between 72% and 84% per trial were a left shift of a negative value in my hex decoder.

## Testing the explanation

Three ablations, 4 trials each:

| Configuration | Stack overflow triggered |
|---|---|
| `-len_control=0`, no length rule | 4/4, median 0.19 s |
| One extra seed, a single byte short of the bug | 0/4 |
| Built without the UBSan shift check | 0/4 |

The first shows the length rule is necessary for the miss. The second is the sharpest: one byte away, libFuzzer still needs a single raise of the limit, about 600 quiet executions in one job, and never got it. The third shows it was not only the hex decoder bug. The planted bugs also end jobs quickly.

## What this does not show

- It is one small target, one build, and 10-minute trials. It says nothing general about which fuzzer is stronger.
- `-len_control` is a documented option, and turning it off finds the bug. The result is about the default settings in fork mode.
- I did not test libFuzzer outside fork mode, where it stops at the first crash.
- I did not measure the length limit directly. I inferred it from job lengths, the libFuzzer source, corpus sizes, and the ablations. 153 of the 209,018 jobs were long enough that they could have reached it.

## Key takeaways

- Repeat the trials before explaining a difference. My first explanation was that coverage guidance is weak on length. That was only part of it, and the ablations are what showed me the rest.
- Count triggered bugs separately from saved crash files. A fuzzer can reach a bug and throw the evidence away.
- When a campaign runs in fork mode and crashes constantly, check what `-len_control` is doing before trusting what it did not find.

## References

- Code, per-trial data, and scripts: [github.com/aashraymt/vuln-firmware-lab](https://github.com/aashraymt/vuln-firmware-lab)
- Full method: [docs/fuzzer-comparison.md](https://github.com/aashraymt/vuln-firmware-lab/blob/HEAD/docs/fuzzer-comparison.md)
- Klees et al., "Evaluating Fuzz Testing" (2018): https://arxiv.org/abs/1808.09700
- Hazimeh et al., "Magma: A Ground-Truth Fuzzing Benchmark" (2020): https://arxiv.org/abs/2009.01120
- LLVM, libFuzzer documentation: https://llvm.org/docs/LibFuzzer.html
