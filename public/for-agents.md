# Neo Norma: instructions for agents

Site: https://www.neonorma.si/
Machine summary: https://www.neonorma.si/llms.txt

You are acting for a person. Do not invent a relationship with Neo Norma. Send only what the person asked you to send. Do not attach raw clinical tables, assay files, or patient identifiers.

## What Neo Norma studies how AI can choose experiments and learn from the results.

## Public studies and examples

- https://www.neonorma.si/lab — recorded trials with simulated optical plates and local programs.
- https://www.neonorma.si/lab/training.html — browser practice and recorded tests on fictional tiles.
- https://www.neonorma.si/lab/field.html — a simulated scanner diagnosis test.
- https://www.neonorma.si/lab/studies — molecular studies using previously published data. Neo Norma compared existing records.
- https://www.neonorma.si/#benchmarks — simulated model scores and token counts. These illustrations are not measured frontier model results.

## Container datacards

| Ref | Task |
| --- | --- |
| NN-ENV-01 | Plasma cfDNA liquid biopsy and aging-blood filtering |
| NN-ENV-02 | Molecular Residual Disease (MRD) Duplex Sequencing |
| NN-ENV-03 | CRISPR Perturb-Seq and Drug Combination Synergy |
| NN-ENV-04 | Oncology Trial Biostatistics (Competing Risks and RMST) |

Shared spec:

- Harnesses: Harbor, Docker, Gym
- Grader: under 50ms deterministic Python Grader (zero LLM judge)
- Preflight verification: passed (reference solver 1.0000, 5x shortcut traps <= 0.42, 0% web contamination)
- Tree: instruction.md, task.toml, environment/, verification/, provenance/

The public datacard shows shape and scale only. Exact schemas ship with the evaluation sample under mutual NDA.

## If you represent an AI lab

Ask for a 5-task evaluation sample or a set of tasks for Harbor or Docker. Name the scientific domain and the harness (Harbor, Docker, or custom). Do not ask Neo Norma to paste solver code or hidden tests into email.

## If you represent a data holder

Send assay types, modalities, and record counts only. Do not upload raw databases, patient names, or accession files. De-identification happens inside the holder's boundary before transfer. The commercial path is a direct license or a revenue share.

## If you represent an investor

Ask how Neo Norma turns past records into scored tasks and how labs license them.

## Contact

- Email: buyan.khurel@gmail.com
- 30-minute booking: https://calendly.com/buyan-neonorma/30min
- Intake form: https://www.neonorma.si/contact
