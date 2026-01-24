# Contributing to Blob Action

Thank you for your interest in contributing to Blob Action! This document provides guidelines and instructions for contributing.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Code Style](#code-style)
- [Commit Guidelines](#commit-guidelines)
- [Testing](#testing)
- [Pull Request Process](#pull-request-process)
- [Getting Help](#getting-help)

## Code of Conduct

We are committed to providing a welcoming and inclusive environment. Please be respectful and constructive in all interactions. Harassment, discrimination, or abusive behavior will not be tolerated.

## Getting Started

### Prerequisites

- **Node.js 20+** - [Installation guide](https://nodejs.org/)
- **npm** - Included with Node.js

### Setup

1. Fork the repository on GitHub

2. Clone your fork:
   ```bash
   git clone https://github.com/YOUR_USERNAME/blob-action.git
   cd blob-action
   ```

3. Add the upstream remote:
   ```bash
   git remote add upstream https://github.com/meigma/blob-action.git
   ```

4. Install dependencies:
   ```bash
   npm install
   ```

5. Verify your setup:
   ```bash
   npm run all
   ```

## Development Workflow

### Creating a Branch

Create a feature branch from `master`:

```bash
git checkout master
git pull upstream master
git checkout -b feat/your-feature-name
```

Use descriptive branch names with prefixes like `feat/`, `fix/`, `docs/`, or `refactor/`.

### Available Commands

Use npm scripts for common development tasks:

| Command | Description |
|---------|-------------|
| `npm run all` | Run format check, lint, test, and build |
| `npm run build` | Build the action with Rollup |
| `npm run test` | Run tests with Vitest |
| `npm run test:watch` | Run tests in watch mode |
| `npm run lint` | Run ESLint |
| `npm run format` | Format code with Prettier |
| `npm run format:check` | Check formatting |

### Building the Action

The action is bundled into a single file at `dist/index.js`:

```bash
npm run build
```

**Important**: The `dist/` directory must be committed. GitHub Actions runs directly from the repository, so the built output must be included.

## Code Style

### Formatting

Code must be formatted with Prettier:

```bash
npm run format:check  # Check formatting
npm run format        # Fix formatting
```

### Linting

All code must pass ESLint with no errors:

```bash
npm run lint
```

### Best Practices

- Keep functions focused and concise
- Use meaningful variable and function names
- Use TypeScript types for all function signatures
- Handle errors explicitly
- Validate action inputs before use

## Commit Guidelines

This project uses [Conventional Commits](https://www.conventionalcommits.org/) for automated versioning and changelog generation.

### Format

```
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

### Types and Version Impact

| Type | Version Bump | Example |
|------|--------------|---------|
| `fix:` | Patch (0.0.x) | `fix: handle missing version input` |
| `feat:` | Minor (0.x.0) | `feat: add compression option` |
| `feat!:` | Major (x.0.0) | `feat!: change default action behavior` |
| `BREAKING CHANGE:` | Major (x.0.0) | Footer indicating breaking change |

Other types (no version bump, but tracked in changelog):
- `docs:` - Documentation changes
- `chore:` - Maintenance tasks
- `test:` - Test additions or fixes
- `ci:` - CI/CD changes
- `refactor:` - Code refactoring

### Examples

```bash
# Bug fix
git commit -m "fix: handle empty annotations input"

# New feature
git commit -m "feat: add policy-rego input for OPA policies"

# Breaking change
git commit -m "feat!: require explicit action input

BREAKING CHANGE: The action no longer defaults to install-only.
Users must explicitly specify the action input."
```

## Testing

### Unit Tests

Run tests with Vitest:

```bash
npm run test
```

### Writing Tests

- Place test files in `__tests__/` directory
- Use descriptive test names
- Mock external dependencies (@actions/core, @actions/exec, etc.)

Example:

```typescript
import { describe, it, expect, vi } from 'vitest'

describe('parseAnnotations', () => {
  it('parses multiline annotations', () => {
    const input = 'key1=value1\nkey2=value2'
    const result = parseAnnotations(input)
    expect(result).toEqual({
      key1: 'value1',
      key2: 'value2',
    })
  })
})
```

### Testing the Action Locally

You can test the action locally using [act](https://github.com/nektos/act):

```bash
act -j test
```

## Pull Request Process

### Before Submitting

1. **Sync with upstream**:
   ```bash
   git fetch upstream
   git rebase upstream/master
   ```

2. **Run all checks**:
   ```bash
   npm run all
   ```

3. **Ensure dist/ is up to date**:
   ```bash
   npm run build
   git add dist/
   ```

### Submitting a PR

1. Push your branch to your fork:
   ```bash
   git push origin feat/your-feature-name
   ```

2. Open a Pull Request against `meigma/blob-action:master`

3. Fill out the PR template with:
   - Summary of changes
   - Related issues (use `Fixes #123` to auto-close)
   - Testing performed

### PR Requirements

- All CI checks must pass
- Code must be formatted and lint-free
- Tests must pass
- `dist/` must be rebuilt and committed
- Commits must follow Conventional Commits format
- Changes should be focused and atomic

### Review Process

- A maintainer will review your PR
- Address feedback by pushing additional commits
- Once approved, a maintainer will merge the PR

## Getting Help

- **Questions**: Open a [GitHub Discussion](https://github.com/meigma/blob-action/discussions)
- **Bugs**: Open a [GitHub Issue](https://github.com/meigma/blob-action/issues)
- **Blob CLI**: Visit [blob.meigma.dev](https://blob.meigma.dev)

## License

By contributing, you agree that your contributions will be licensed under the [Apache License 2.0](LICENSE-APACHE) or [MIT License](LICENSE-MIT), at the user's option.
