/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-afac4cd2'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "registerSW.js",
    "revision": "1872c500de691dce40960bb85481de07"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "7d94e6b40c53255f891865c9cf290b38"
  }, {
    "url": "pwa-512x512.png",
    "revision": "fe7839de55c1d8bdc30449d16e6b290e"
  }, {
    "url": "pwa-192x192.png",
    "revision": "1187338f10bb9571c0b1c3927290dac7"
  }, {
    "url": "privacy.html",
    "revision": "36de4de39c876f94621e54b66046c64c"
  }, {
    "url": "index.html",
    "revision": "7e06b344cccc4fd97d94cbef28b21d20"
  }, {
    "url": "icon.svg",
    "revision": "53c6d93c09fdd35463c75114c50bbac2"
  }, {
    "url": "favicon.ico",
    "revision": "8367da4f67acb04cce799f25205173d8"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "4e4b30219478039767123b2cca7b2022"
  }, {
    "url": "assets/web-Dd1OoKOV.js",
    "revision": null
  }, {
    "url": "assets/web-Cq6k1yOQ.js",
    "revision": null
  }, {
    "url": "assets/web-BLyPb03S.js",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-800-normal-CusIZhrK.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-800-normal-BRNHt2w0.woff",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-700-normal-DqEcQeE5.woff",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-700-normal-CfpNZvy6.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-600-normal-DLTa1BUW.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-600-normal-BR_Ojra4.woff",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-500-normal-DYtqi0QS.woff",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-500-normal-Bf-nb4oT.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-400-normal-Dhut76fR.woff2",
    "revision": null
  }, {
    "url": "assets/plus-jakarta-sans-latin-400-normal-BDKaGhyp.woff",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-latin-700-normal-D3wTyLJW.woff",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-latin-700-normal-BYuf6tUa.woff2",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-latin-600-normal-C8RAYTDA.woff2",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-latin-600-normal-BfsvjouI.woff",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-latin-500-normal-CJOVTJB7.woff",
    "revision": null
  }, {
    "url": "assets/jetbrains-mono-latin-500-normal-BWZEU5yA.woff2",
    "revision": null
  }, {
    "url": "assets/index-DYGtd7QF.css",
    "revision": null
  }, {
    "url": "assets/index-C8YfAL_G.js",
    "revision": null
  }, {
    "url": "assets/crucible_comic_backdrop_1794523920859-B8oLbGPM.jpg",
    "revision": null
  }, {
    "url": "assets/bangers-latin-400-normal-DeHY8Ncq.woff2",
    "revision": null
  }, {
    "url": "assets/bangers-latin-400-normal-BAEm-Pv0.woff",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "4e4b30219478039767123b2cca7b2022"
  }, {
    "url": "icon.svg",
    "revision": "53c6d93c09fdd35463c75114c50bbac2"
  }, {
    "url": "privacy.html",
    "revision": "36de4de39c876f94621e54b66046c64c"
  }, {
    "url": "pwa-192x192.png",
    "revision": "1187338f10bb9571c0b1c3927290dac7"
  }, {
    "url": "pwa-512x512.png",
    "revision": "fe7839de55c1d8bdc30449d16e6b290e"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "7d94e6b40c53255f891865c9cf290b38"
  }, {
    "url": ".well-known/assetlinks.json",
    "revision": "9a442e78ca40027fb30680dfe77006d0"
  }, {
    "url": "manifest.webmanifest",
    "revision": "f66bb98e951d8b9ba78f86bdd31ee710"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
