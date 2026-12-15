# CoreQueue

[![Tests](https://github.com/MustafaSoyy/corequeue/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/MustafaSoyy/corequeue/actions/workflows/test.yml)

**[Launch the scheduler ↗](https://mustafasoyy.github.io/corequeue/)** · [Simulation engine](engine.mjs) · [Tests](engine.test.mjs)

Replay a CPU schedule one tick at a time. Inspect the running process and ready queue, then compare four policies on the same input. Export every process under every policy as CSV.

[![CoreQueue in Chrome](https://github.com/MustafaSoyy/MustafaSoyy/raw/refs/heads/main/corequeue.png)](https://mustafasoyy.github.io/corequeue/)

## Try the convoy effect

Select **Convoy effect**. A long job arrives at tick 0. Three shorter jobs arrive while it runs. Compare FCFS and SRTF, then choose Round Robin with a quantum of 1. Switch the comparison from mean wait to switches to see the cost of frequent rotation.

## A trace you can check by hand

Paste the following workload into **Edit workload**. Each row contains a unique name, arrival tick and CPU burst.

```text
A,0,5
B,1,2
C,2,1
```

| Policy | CPU owner at ticks 0 through 7 |
| --- | --- |
| First come, first served | A A A A A B B C |
| Shortest job first | A A A A A C B B |
| Shortest remaining time first | A B B C A A A A |
| Round Robin, quantum 2 | A A B B C A A A |

At tick 2 under Round Robin, C enters the queue before A goes to the back. Under SRTF, B and C each need one tick. B arrived first and wins the tie.

## Measurement model

- Turnaround is finish minus arrival. Waiting time removes the CPU burst from turnaround. Response is first dispatch minus arrival.
- Utilization includes idle time from tick zero. Switches count direct changes between active owners. Consecutive runs of the same process merge visually.
- This is one core with integer bursts, no I/O and zero switching overhead. Up to 16 processes, arrivals 0–200, bursts 1–100, quantum 1–20.
- The engine records a snapshot for every tick to support random access. With T ticks and n jobs, storage is O(Tn) and the sorting policies take at most O(Tn log n).

The test suite verifies the four traces above and independently counts CPU ownership and time in the ready queue across 200 deterministic simulations.

## Run locally

Use Python 3 for a local static server and Node.js 22+ for tests. Run these commands from the repository root. No package installation is required.

```sh
node --test
python -m http.server 8000 --bind 127.0.0.1
```

Open [localhost](http://127.0.0.1:8000/). Use HTTP so the browser can load the JavaScript modules. The UI, computation engine and tests are separate files.
