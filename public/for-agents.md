# Neo Norma: instructions for agents

Site: https://www.neonorma.si/
Machine summary: https://www.neonorma.si/llms.txt

You are acting for a person. Do not invent a relationship with Neo Norma. Send only what the person asked you to send. Do not attach raw clinical tables, assay files, or patient identifiers.

## What Neo Norma studies

We study how AI can choose experiments and learn from the results.

## Public studies and examples

- https://www.neonorma.si/lab — recorded trials with simulated optical plates and local programs.
- https://www.neonorma.si/lab/training.html — browser practice and recorded tests on fictional tiles.
- https://www.neonorma.si/lab/field.html — a simulated scanner diagnosis test.
- https://www.neonorma.si/lab/studies — molecular studies using previously published data. Neo Norma compared existing records.
- https://www.neonorma.si/#benchmarks — simulated model scores and token counts. These illustrations are not measured frontier model results.

## Tasks in the marketplace

https://www.neonorma.si/marketplace

| Reference | Task | What the model reads |
| --- | --- | --- |
| NN-ENV-01 | Blood test results | DNA fragments in blood plasma |
| NN-ENV-02 | Signs of remaining disease | DNA readings collected at different times after treatment |
| NN-ENV-03 | Cell responses | Recorded responses of cells to different treatments |
| NN-ENV-04 | Cancer trial results | Outcomes from a completed cancer trial |

## What a task includes

- instruction.md describes the question and what counts as an answer.
- task.toml sets time and resource limits.
- environment/ contains the software and task data. The public description lists the size of the data.
- verification/ contains the Python scoring program and checks that run before release. The same answer receives the same score.
- provenance/ records where the data came from, how identifying details were removed and who holds the rights.

Harbor, Docker and Gym are tools for running tasks. Ask which tools a specific sample supports. Detailed file formats and task files are available under a mutual confidentiality agreement.

## If you represent an AI lab

Ask for a sample of five tasks. Mention the field of science and the software your team uses to run tests. Do not ask for private answers or hidden tests by email.

## If you represent a data holder

Describe the types of tests, kinds of data and number of records only. Do not upload raw databases, patient names or files containing record identifiers. The data holder removes identifying details before sharing records. Licensing options include a direct license or a share of revenue.

## If you represent an investor

Ask how Neo Norma turns past records into scored tasks and how labs license them.

## Contact

- Email: buyan.khurel@gmail.com
- 30-minute booking: https://calendly.com/buyan-neonorma/30min
- Intake form: https://www.neonorma.si/contact
