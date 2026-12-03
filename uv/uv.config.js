(() => {
    const uvPfx = "/uv/";
    let loc;

    if (typeof document !== "undefined" && document.baseURI) {
        loc = new URL("./", document.baseURI).pathname.replace(/\\/$/, "");
    } else {
        const pathname = self.location.pathname;
        const uvIndex = pathname.indexOf(uvPfx);
        loc = uvIndex >= 0
            ? pathname.substring(0, uvIndex)
            : pathname.substring(0, pathname.lastIndexOf("/"));
    }

    self.__uv$config = {
        prefix: loc + uvPfx + "service/",
        encodeUrl: Ultraviolet.codec.xor.encode,
        decodeUrl: Ultraviolet.codec.xor.decode,
        handler: loc + uvPfx + "uv.handler.js",
        client: loc + uvPfx + "uv.client.js",
        bundle: loc + uvPfx + "uv.bundle.js",
        config: loc + uvPfx + "uv.config.js",
        sw: loc + uvPfx + "uv.sw.js",
        stockSW: loc + uvPfx + "sw.js",
        loc: loc,
    };
})();
