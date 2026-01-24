# Blob Action

GitHub Action to install and use the `blob` CLI for OCI artifact management with signing and attestation support.

## Features

- Install and cache the `blob` CLI
- Push directories to OCI registries as blob archives
- Pull blob archives from OCI registries
- Verify archive signatures and policies
- Inspect archive metadata
- Sigstore keyless signing support
- Cosign verification of CLI downloads

## Usage

### Install Only

```yaml
- name: Install blob CLI
  uses: meigma/blob-action@v1
  with:
    action: install-only
    version: latest
```

### Push with Signing

```yaml
permissions:
  packages: write
  id-token: write  # For Sigstore keyless signing

steps:
  - uses: docker/login-action@v3
    with:
      registry: ghcr.io
      username: ${{ github.actor }}
      password: ${{ secrets.GITHUB_TOKEN }}

  - name: Push archive
    id: push
    uses: meigma/blob-action@v1
    with:
      action: push
      ref: ghcr.io/${{ github.repository }}:${{ github.sha }}
      path: ./dist
      sign: true
      annotations: |
        org.opencontainers.image.source=${{ github.server_url }}/${{ github.repository }}
        org.opencontainers.image.revision=${{ github.sha }}

  - name: Generate attestation
    uses: actions/attest-build-provenance@v2
    with:
      subject-name: ghcr.io/${{ github.repository }}
      subject-digest: ${{ steps.push.outputs.digest }}
      push-to-registry: true
```

### Pull with Verification

```yaml
- name: Pull and verify
  uses: meigma/blob-action@v1
  with:
    action: pull
    ref: ghcr.io/org/repo@sha256:abc123...
    path: ./extracted
    policy: .github/policies/production.yaml
```

### Verify Signatures and Attestations

Create a policy file (e.g., `.github/policies/production.yaml`):

```yaml
# Verify Sigstore signature from GitHub Actions
signature:
  keyless:
    issuer: https://token.actions.githubusercontent.com
    identity: https://github.com/myorg/myrepo/.github/workflows/release.yml@refs/heads/main

# Verify SLSA provenance attestation
provenance:
  slsa:
    repository: myorg/myrepo
    branch: main
```

Then verify the archive:

```yaml
- name: Verify archive
  uses: meigma/blob-action@v1
  with:
    action: verify
    ref: ghcr.io/org/repo@sha256:abc123...
    policy: .github/policies/production.yaml
```

### Inspect Archive

```yaml
- name: Inspect archive
  id: inspect
  uses: meigma/blob-action@v1
  with:
    action: inspect
    ref: ghcr.io/org/repo:latest

- name: Use outputs
  run: |
    echo "Digest: ${{ steps.inspect.outputs.digest }}"
    echo "Files: ${{ steps.inspect.outputs.file-count }}"
    echo "Size: ${{ steps.inspect.outputs.total-size }}"
```

## Inputs

| Input | Description | Default |
|-------|-------------|---------|
| `version` | Blob CLI version to install | `latest` |
| `verify-checksum` | Verify checksums.txt signature with Cosign | `true` |
| `action` | Operation: `push`, `pull`, `verify`, `inspect`, `install-only` | `install-only` |
| `ref` | OCI reference (e.g., `ghcr.io/org/repo:tag`) | - |
| `path` | Source directory (push) or destination (pull) | `.` |
| `sign` | Sign manifest with Sigstore keyless signing | `false` |
| `compression` | Compression type: `zstd`, `none` | `zstd` |
| `annotations` | Manifest annotations (multiline key=value) | - |
| `policy` | Policy files for verification (multiline, one per line) | - |
| `policy-rego` | Path to OPA Rego policy file | - |
| `no-default-policy` | Skip policies from config file | `false` |

## Outputs

| Output | Description |
|--------|-------------|
| `digest` | Manifest digest after push (sha256:...) |
| `version` | Installed blob CLI version |
| `file-count` | Number of files in archive |
| `total-size` | Total archive size in bytes |

## License

This project is dual-licensed under either:

- Apache License, Version 2.0 ([LICENSE-APACHE](LICENSE-APACHE))
- MIT License ([LICENSE-MIT](LICENSE-MIT))

at your option.
