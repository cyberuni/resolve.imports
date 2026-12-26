---
title: Matching rules and limits
description: Which key and condition resolve picks, and where it differs from Node.js.
---

## Keys

A key equal to the specifier is tried first. Then keys that contain `*` are tried, in
[`patternKeyCompare`](/resolve.imports/reference/#patternkeycompare) order. The part of the specifier
that `*` stands for, slashes included, replaces every `*` in the target.

```ts
import { resolve } from 'resolve.imports'

const manifest = {
	content: {
		imports: {
			'#*': './all/*',
			'#lib/*': './lib/*/*.js',
			'#lib/main': './main.js'
		}
	}
}

console.log(resolve(manifest, '#lib/main')) // => './main.js'
console.log(resolve(manifest, '#lib/a/b')) // => './lib/a/b/a/b.js'
console.log(resolve(manifest, '#other')) // => './all/other'
```

### Only the text before `*` is compared

The text after `*` in a key is not compared with the specifier. That many characters are cut from the end of the specifier.
A key with a file extension therefore also matches other extensions, and can give a wrong result.

```ts
import { resolve } from 'resolve.imports'

const manifest = {
	content: {
		imports: { '#lib/*.js': './js/*.js', '#lib/*.ts': './ts/*.ts' }
	}
}

console.log(resolve(manifest, '#lib/a.ts')) // => './js/a.js'
console.log(resolve(manifest, '#lib/abcd')) // => './js/a.js'
```

If your `imports` field relies on extensions to tell keys apart, check the extension yourself.

## Conditions

In a condition object, the first key that is in your `conditions` wins. The order of the object's keys
decides, not the order of your list. `default` is used when no key is in your list.

```ts
import { resolve } from 'resolve.imports'

const manifest = {
	content: {
		imports: {
			'#a': { node: './node.js', import: './import.js', default: './default.js' }
		}
	}
}

console.log(resolve(manifest, '#a', { conditions: ['import', 'node'] })) // => './node.js'
console.log(resolve(manifest, '#a', { conditions: ['browser'] })) // => './default.js'
```

Once a condition matches, `default` is not used, even if the matched branch gives nothing.
For a key with `*`, the next matching key is tried. For a key equal to the specifier, the result is `undefined`.

```ts
import { resolve } from 'resolve.imports'

const manifest = {
	content: {
		imports: {
			'#a': { node: { require: './a.cjs' }, default: './a.js' },
			'#lib/*': { node: { require: './lib/*.cjs' }, default: './lib/*.js' },
			'#*': './all/*'
		}
	}
}
const options = { conditions: ['node'] }

console.log(resolve(manifest, '#a', options)) // => undefined
console.log(resolve(manifest, '#lib/x', options)) // => './all/lib/x'
```

## Arrays

An array gives its first item that resolves to a non-empty string. `resolve` does not check that the file exists,
so later items are used only when an earlier one matches no condition.

```ts
import { resolve } from 'resolve.imports'

const manifest = {
	content: { imports: { '#a': [{ node: './node.js' }, './first.js', './second.js'] } }
}

console.log(resolve(manifest, '#a')) // => './first.js'
console.log(resolve(manifest, '#a', { conditions: ['node'] })) // => './node.js'
```

## Targets that throw

Under `default`, only a string works. A nested object or an array there throws a `TypeError`.

```ts
import { resolve } from 'resolve.imports'

const manifest = {
	content: {
		imports: {
			'#a': { default: { node: './a.js' } },
			'#b': { default: ['./b.js'] }
		}
	}
}

resolve(manifest, '#a', { conditions: ['node'] }) // => throws TypeError
resolve(manifest, '#b') // => throws TypeError
```

Node.js accepts `null` as a target to exclude a path. Under a key with `*`, `resolve` throws a `TypeError`
without an error code. The `ImportMap` type does not include `null`.

```ts
import { resolve } from 'resolve.imports'

const content = JSON.parse('{ "imports": { "#lib/*": "./lib/*", "#lib/private/*": null } }')

resolve({ content }, '#lib/private/key.js') // => throws TypeError
```

A `null` under `default` in a key equal to the specifier is returned as `null`, which the return type leaves out.

```ts
import { resolve } from 'resolve.imports'

const content = JSON.parse('{ "imports": { "#a": { "default": null } } }')

console.log(resolve({ content }, '#a')) // => null
```

A key with two `*` throws an `Error` when `imports` has another key with `*`
and no key equals the specifier.

```ts
import { resolve } from 'resolve.imports'

const manifest = { content: { imports: { '#a/*/*': './a/*', '#b/*': './b/*' } } }

resolve(manifest, '#b/x') // => throws Error
```

## Differences from Node.js

These results were compared with Node.js 24.24.0.

| `imports` and specifier | Node.js | `resolve` |
| --- | --- | --- |
| `"#i/*.js": "./s/*.js"` with `#i/foo.ts` | not defined | `./s/foo.js` |
| `"#i/*": "./s/*"` with `#i/` | invalid specifier | `./s/` |
| `"#a": { "default": "./d.js", "node": "./n.js" }` with `node` | `./d.js` | `./n.js` |
| `"#a": { "node": { "require": "./c.js" }, "default": "./d.js" }` with `node`, `import` | `./d.js` | `undefined` |
| `"#a": { "default": { "node": "./n.js" } }` with `node` | `./n.js` | throws `TypeError` |

The matched text is also read as a
[replacement pattern](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replace#specifying_a_string_as_the_replacement),
so `$` sequences in a specifier can change the result.

```ts
import { resolve } from 'resolve.imports'

const manifest = { content: { imports: { '#i/*': './s/*' } } }

console.log(resolve(manifest, '#i/$&')) // => './s/*'
```

No target is validated: the result can be any string in `package.json`, such as a package name.
