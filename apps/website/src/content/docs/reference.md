---
title: API reference
description: The functions that resolve.imports and pattern-key-compare export.
---

| Package | Function | Returns |
| --- | --- | --- |
| `resolve.imports` | [`resolve`](#resolve) | the target string, or `undefined` |
| `pattern-key-compare` | [`patternKeyCompare`](#patternkeycompare) | `-1`, `0` or `1` |

## resolve

```text
resolve(
  manifest: ImportsFieldManifest,
  specifier: string,
  options?: ResolveOptions
): string | undefined
```

Looks `specifier` up in `manifest.content.imports` and returns its target.
[Matching rules and limits](/resolve.imports/matching/) says which key and which condition win.

```ts
import { resolve } from 'resolve.imports'

const manifest = {
	content: {
		imports: {
			'#feature': {
				node: { import: './node.mjs', require: './node.cjs' },
				default: './browser.mjs'
			},
			'#utils/*': ['./src/utils/*.js', './fallback/*.js']
		}
	}
}

console.log(resolve(manifest, '#feature')) // => './browser.mjs'
console.log(resolve(manifest, '#feature', { conditions: ['node', 'import'] })) // => './node.mjs'
console.log(resolve(manifest, '#utils/date')) // => './src/utils/date.js'
```

### Arguments

```ts
import type { ImportsFieldManifest, ImportMap, ResolveOptions } from 'resolve.imports'

const target: ImportMap = [{ node: './a.js' }, './b.js']
const manifest: ImportsFieldManifest = {
	path: '/project/', // optional, used in error messages
	base: '/project/src/main.js', // optional, used in error messages
	content: { imports: { '#a': target } } // the parsed package.json
}
const options: ResolveOptions = { conditions: ['node'] }
```

- `manifest.content` is the parsed `package.json`. Only its `imports` field is read.
- `options.conditions` lists the active conditions. None is active unless you list it, `node` and `import` included.

### Errors

`resolve` throws in these cases. It checks them in this order.

| When | `error.name` |
| --- | --- |
| `specifier` does not start with `#` | `Error` |
| `specifier` is exactly `#` or `#/` | `TypeError [ERR_INVALID_MODULE_SPECIFIER]` |
| No key gives a target | `TypeError [ERR_PACKAGE_IMPORT_NOT_DEFINED]` |
| The target starts with `#` | `Error` |

The two `TypeError` cases also set `error.code` to the name in brackets. The error classes are not exported.

```ts
import { resolve } from 'resolve.imports'

const manifest = { path: '/project', base: '/project/main.js', content: {} }

try {
	resolve(manifest, '#a')
} catch (error: any) {
	console.log(error.code) // => 'ERR_PACKAGE_IMPORT_NOT_DEFINED'
	console.log(error.message) // => 'Package import specifier "#a" is not defined in package /project/package.json imported from /project/main.js'
}

resolve(manifest, 'a') // => throws Error
resolve(manifest, '#') // => throws TypeError [ERR_INVALID_MODULE_SPECIFIER]
```

A target that is another `#` specifier is not followed.

```ts
import { resolve } from 'resolve.imports'

const manifest = { content: { imports: { '#a': '#b', '#b': './b.js' } } }

resolve(manifest, '#a') // => throws Error
```

Some targets throw a plain `TypeError`. See [targets that throw](/resolve.imports/matching/#targets-that-throw).

### When it returns `undefined`

A key that equals the specifier can match no condition. `resolve` then returns `undefined` instead of throwing.

```ts
import { resolve } from 'resolve.imports'

const manifest = { content: { imports: { '#a': { node: './a.js' } } } }

console.log(resolve(manifest, '#a')) // => undefined
```

## patternKeyCompare

```text
patternKeyCompare(a: string, b: string): -1 | 0 | 1
```

A comparison function for `Array.prototype.sort`. It puts the more specific key first:

1. The key with more text before `*` comes first.
2. If that is equal, the longer key comes first.
3. Otherwise it returns `0`.

It follows `PATTERN_KEY_COMPARE` of the
[Node.js resolution algorithm](https://nodejs.org/api/esm.html#resolution-algorithm-specification),
for keys that contain `*`.

```ts
import { patternKeyCompare } from 'pattern-key-compare'

console.log(['#*', '#a/*', '#a/*.js', '#a/b/*'].sort(patternKeyCompare)) // => [ '#a/b/*', '#a/*.js', '#a/*', '#*' ]
console.log(patternKeyCompare('#a/*', '#*')) // => -1
console.log(patternKeyCompare('#a/*', '#b/*')) // => 0
```

Each key must contain exactly one `*`, or it throws an `Error`.

```ts
import { patternKeyCompare } from 'pattern-key-compare'

patternKeyCompare('#a', '#b/*') // => throws Error
patternKeyCompare('#a/*/*', '#b/*') // => throws Error
```

`sort` does not call the function for an array with one item, so a single key is never checked.

```ts
import { patternKeyCompare } from 'pattern-key-compare'

console.log(['#a'].sort(patternKeyCompare)) // => [ '#a' ]
```
