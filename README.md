# DreamNet Meme Engine

A standalone DreamNet project for creating drafts, tracking creative
lineage, and learning from verified outcomes.

## What Runs

This standalone core runs locally without dependencies, network access,
or credentials. It creates caption drafts, binds variants and remixes to
their exact parent, and compares sibling variants without mixing estimates
with observations.

```sh
node --test
node examples/demo.mjs
```

The demo uses estimates, not measured engagement. An observed result
requires a caller-provided evidence hash; the engine does not independently
verify it. Counts use comparable displays and unique reactions. A difference
in rates is not a causal winner, and a digest is not an ownership claim.

## Provenance And Scope

This is a newly authored implementation of DreamNet's existing Meme Engine
concept. It does not redistribute the earlier app export, its provider
proxy or templates, or any Sparkz or Zoostr code. There is no hosted service,
automatic posting, wallet functionality, or claims of measured outcomes.
Cultural memory and optional interoperability adapters are follow-on work.

## License

Included first-party material is licensed under Apache-2.0. See
[LICENSE](LICENSE) and [NOTICE](NOTICE). Material added later must be
reviewed for redistribution rights and retain required attribution.
