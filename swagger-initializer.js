window.onload = function() {
  window.ui = SwaggerUIBundle({
    url: FUSIO_URL,
    dom_id: '#swagger-ui',
    deepLinking: true,
    presets: [
      SwaggerUIBundle.presets.apis
    ],
    plugins: [
      SwaggerUIBundle.plugins.DownloadUrl
    ],
    layout: "BaseLayout",

    // Strip X-Requested-With before the browser sends the preflight.
    // Cloud Run's ingress proxy silently removes this header from the
    // Access-Control-Allow-Headers response, causing CORS preflight
    // failures for any request that includes it. Swagger UI adds
    // X-Requested-With by default via jQuery/XMLHttpRequest conventions.
    // See: https://github.com/akibadigital/custom-swagger-initializer
    requestInterceptor: function(req) {
      if (req && req.headers) {
        delete req.headers["X-Requested-With"];
        delete req.headers["x-requested-with"];
      }
      return req;
    }
  });
};
