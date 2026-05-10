const NEXGEN_GA_MEASUREMENT_ID = "G-CL9VCFYTL9";

function isConfiguredMeasurementId(measurementId) {
  return /^G-[A-Z0-9]+$/.test(measurementId);
}

(function initializeGoogleAnalytics() {
  if (!isConfiguredMeasurementId(NEXGEN_GA_MEASUREMENT_ID)) {
    console.info("Google Analytics measurement ID is not configured.");
    return;
  }

  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }

  window.gtag = gtag;
  gtag("js", new Date());
  gtag("config", NEXGEN_GA_MEASUREMENT_ID);

  const analyticsScript = document.createElement("script");
  analyticsScript.async = true;
  analyticsScript.src = `https://www.googletagmanager.com/gtag/js?id=${NEXGEN_GA_MEASUREMENT_ID}`;
  document.head.appendChild(analyticsScript);
})();
