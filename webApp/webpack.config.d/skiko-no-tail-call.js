// Safari 27.2 (macOS and iOS, so every browser on an iPhone) shows the web app as a white page
// once the opening animation has played. Cause: WebKit bug 329421
// (https://bugs.webkit.org/show_bug.cgi?id=329421, JetBrains CMP-10986). When a JavaScript
// function that tail-calls into WebAssembly gets optimised, an f32/f64 argument of 0 or 1
// arrives in Wasm as NaN. JavaScriptCore is the only engine that makes calls in tail position
// (`return f(x)`, or an arrow function body `=> f(x)`) proper tail calls, which is why only
// Safari breaks.
//
// Skiko's skiko.mjs passes every Skia call through such a wrapper:
//     export let X = (...a) => (X = loadedWasm._["X"])(...a)
// Kotlin keeps the wrapper it was handed at start-up, so every frame goes through it. The first
// few hundred calls run unoptimised and draw correctly. Once the JIT compiles the wrappers, Skia
// receives NaN sizes and positions and draws nothing. All that is left of each frame is Skiko's
// white clear (SkiaLayer.web.kt: canvas.clear(Color.WHITE)), even in dark mode.
//
// A call inside a `try` block is never a tail call, so this rewrites every wrapper to
//     (...a)=>{try{return(X=loadedWasm._["X"])(...a)}finally{}}
// It edits the emitted bundle after Terser, so the minifier can't fold it back into a tail call.
// The build fails if it finds no wrapper (Skiko changed their shape: check whether the WebKit bug
// is still open before adapting this), or if one survives.
//
// Remove this file once the Safari versions in use carry the WebKit fix.
;(function () {
    const NAME = 'SkikoNoTailCall';
    // Source form: (...a) => (X = loadedWasm._["X"])(...a). Minified: (...e)=>(X=loadedWasm._.X)(...e).
    // The quotes may be escaped (\"), when a development build wraps each module in eval("…").
    const WRAPPER =
        /\(\.\.\.([\w$]+)\)\s*=>\s*(\(\s*[\w$]+\s*=\s*[\w$]+\._(?:\.[\w$]+|\[\\?"[\w$]+\\?"\])\s*\))\s*\(\s*\.\.\.\1\s*\)/g;
    const scripts = (assets) => Object.keys(assets).filter((name) => /\.m?js$/.test(name));

    config.plugins = config.plugins || [];
    config.plugins.push({
        apply(compiler) {
            const { Compilation, WebpackError, sources } = compiler.webpack;
            compiler.hooks.thisCompilation.tap(NAME, (compilation) => {
                let rewritten = 0;
                compilation.hooks.processAssets.tap(
                    // Terser runs at OPTIMIZE_SIZE; source maps are written at DEV_TOOLING, after this.
                    { name: NAME, stage: Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE_SIZE + 1 },
                    (assets) => {
                        for (const name of scripts(assets)) {
                            const asset = compilation.getAsset(name);
                            const code = asset.source.source().toString();
                            let patched = null;
                            for (const match of code.matchAll(WRAPPER)) {
                                const [whole, args, callee] = match;
                                patched = patched || new sources.ReplaceSource(asset.source, name);
                                patched.replace(
                                    match.index,
                                    match.index + whole.length - 1,
                                    `(...${args})=>{try{return${callee}(...${args})}finally{}}`,
                                );
                                rewritten++;
                            }
                            if (patched) compilation.updateAsset(name, patched);
                        }
                    },
                );
                compilation.hooks.processAssets.tap(
                    { name: NAME, stage: Compilation.PROCESS_ASSETS_STAGE_ANALYSE },
                    (assets) => {
                        const left = scripts(assets).filter((name) =>
                            new RegExp(WRAPPER.source).test(compilation.getAsset(name).source.source().toString()),
                        );
                        if (rewritten === 0) {
                            compilation.errors.push(
                                new WebpackError(
                                    `${NAME}: found no Skiko wrapper to rewrite. Skiko changed their shape: ` +
                                        'see webApp/webpack.config.d/skiko-no-tail-call.js.',
                                ),
                            );
                        } else if (left.length > 0) {
                            compilation.errors.push(
                                new WebpackError(`${NAME}: Skiko tail-call wrappers are left in ${left.join(', ')}.`),
                            );
                        } else {
                            compilation.logger.info(`${NAME}: rewrote ${rewritten} Skiko wrappers.`);
                        }
                    },
                );
            });
        },
    });
})();
