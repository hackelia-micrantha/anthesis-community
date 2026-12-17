# Third-party notices

## Phyllotaxis Chroma and Venation

- Component: `@micrantha/phyllotaxis@0.1.0-alpha.3`, exported `chroma.css` and `venation.css`.
- Source: [public npm release](https://www.npmjs.com/package/@micrantha/phyllotaxis/v/0.1.0-alpha.3).
- Project: Micrantha Phyllotaxis contributors; Apache-2.0 (the package supplies no separate named copyright notice).
- Paths: `web/assets/phyllotaxis/{chroma.css,venation.css,LICENSE.txt}`.

These files are unmodified public release artifacts for the existing build-free Cloudflare static asset path, not a second design implementation. The exact dependency is locked in `test/package-lock.json`; the Public Site workflow verifies the projected bytes against the installed package. Upgrade the lock and all three assets together. No package JavaScript or React runtime is delivered to the browser.
