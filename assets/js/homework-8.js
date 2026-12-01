
"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const datasetInput = document.getElementById("dataset");
  const calculateButton = document.getElementById("calculate");
  const errorElement = document.getElementById("dataset-error");

  const format = value => {
    const clean = Math.abs(value) < 1e-12 ? 0 : value;
    return clean.toFixed(4);
  };

  function parseDataset(text) {
    const lines = text.split(/\r?\n/)
      .map(line => line.trim())
      .filter(line => line.length > 0);

    if (lines.length < 2) {
      throw new Error(
        "Please enter at least two paired observations."
      );
    }

    return lines.map((line, index) => {
      const values = line.split(",").map(value => value.trim());

      if (
        values.length !== 2 ||
        values.some(value => value === "")
      ) {
        throw new Error(
          `Invalid observation at line ${index + 1}. ` +
          "Use the format X,Y."
        );
      }

      const x = Number(values[0]);
      const y = Number(values[1]);

      if (!Number.isFinite(x) || !Number.isFinite(y)) {
        throw new Error(
          `Invalid numeric value at line ${index + 1}.`
        );
      }

      return { x, y };
    });
  }

  function calculateStatistics(data) {
    const n = data.length;

    // Sample means.
    const meanX =
      data.reduce((sum, point) => sum + point.x, 0) / n;

    const meanY =
      data.reduce((sum, point) => sum + point.y, 0) / n;

    // Centered sums.
    let Sxx = 0;
    let Syy = 0;
    let Sxy = 0;

    for (const point of data) {
      const dx = point.x - meanX;
      const dy = point.y - meanY;

      Sxx += dx * dx;
      Syy += dy * dy;
      Sxy += dx * dy;
    }

    if (
      !Number.isFinite(Sxx) ||
      !Number.isFinite(Syy) ||
      !Number.isFinite(Sxy)
    ) {
      throw new Error(
        "The dataset contains values too large for " +
        "a reliable numerical calculation."
      );
    }

    if (Sxx <= 0 || Syy <= 0) {
      throw new Error(
        "Both variables must have positive variance " +
        "to calculate correlation and both regression lines."
      );
    }

    // Sample variances and covariance.
    const varianceX = Sxx / (n - 1);
    const varianceY = Syy / (n - 1);
    const covariance = Sxy / (n - 1);

    // Pearson correlation.
    const r = Sxy / Math.sqrt(Sxx * Syy);

    // Regression Y on X: Y = aYX + bYX * X.
    const bYX = Sxy / Sxx;
    const aYX = meanY - bYX * meanX;

    // Regression X on Y: X = aXY + bXY * Y.
    const bXY = Sxy / Syy;
    const aXY = meanX - bXY * meanY;

    // Geometric mean of regression slopes.
    const product = bYX * bXY;
    const geometricMean = Math.sqrt(Math.max(0, product));

    // Restore the sign of the correlation.
    const signedGeometricMean =
      Math.sign(bYX) * geometricMean;

    return {
      n,
      meanX,
      meanY,
      Sxx,
      Syy,
      Sxy,
      varianceX,
      varianceY,
      covariance,
      r,
      aYX,
      bYX,
      aXY,
      bXY,
      product,
      geometricMean,
      signedGeometricMean
    };
  }

  function renderDataset(data) {
    const rows = data.map((point, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${point.x}</td>
        <td>${point.y}</td>
      </tr>
    `).join("");

    document.getElementById("dataset-table").innerHTML = `
      <table class="hw-table">
        <thead>
          <tr>
            <th>Observation</th>
            <th>X</th>
            <th>Y</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    `;
  }

  function displayResults(data, stats) {
    const {
      n, meanX, meanY,
      Sxx, Syy, Sxy,
      varianceX, varianceY, covariance,
      r, aYX, bYX, aXY, bXY,
      product, geometricMean, signedGeometricMean
    } = stats;

    // Dataset table.
    renderDataset(data);

    // Mean and centered sums.
    document.getElementById("summary-result").innerHTML = `
      <p><strong>Observations (n):</strong> ${n}</p>

      <p><strong>Mean X:</strong> ${format(meanX)}</p>
      <p><strong>Mean Y:</strong> ${format(meanY)}</p>

      <p><strong>Sxx:</strong> ${format(Sxx)}</p>
      <p><strong>Syy:</strong> ${format(Syy)}</p>
      <p><strong>Sxy:</strong> ${format(Sxy)}</p>

      <p>
        <strong>Sample variance of X:</strong>
        ${format(varianceX)}
      </p>

      <p>
        <strong>Sample variance of Y:</strong>
        ${format(varianceY)}
      </p>

      <p>
        <strong>Sample covariance:</strong>
        ${format(covariance)}
      </p>
    `;

    // Pearson correlation.
    let correlationDescription;

    if (Math.abs(r) < 1e-12) {
      correlationDescription =
        "The variables are uncorrelated: " +
        "no linear correlation is detected.";
    } else if (r > 0) {
      correlationDescription =
        "The variables have a positive linear correlation.";
    } else {
      correlationDescription =
        "The variables have a negative linear correlation.";
    }

    document.getElementById("correlation-result").innerHTML = `
      <p>
        <strong>Pearson correlation coefficient (r):</strong>
        ${format(r)}
      </p>

      <p>${correlationDescription}</p>
    `;

    // Regression of Y on X.
    document.getElementById("regression-y-result").innerHTML = `
      <p>
        <strong>Slope (b):</strong>
        ${format(bYX)}
      </p>

      <p>
        <strong>Intercept (a):</strong>
        ${format(aYX)}
      </p>

      <p>
        <strong>Regression equation:</strong>
      </p>

      <p class="hw-equation">
        Ŷ = ${format(aYX)}
        ${bYX < 0 ? "-" : "+"}
        ${format(Math.abs(bYX))} X
      </p>
    `;

    // Regression of X on Y.
    document.getElementById("regression-x-result").innerHTML = `
      <p>
        <strong>Slope (b):</strong>
        ${format(bXY)}
      </p>

      <p>
        <strong>Intercept (a):</strong>
        ${format(aXY)}
      </p>

      <p>
        <strong>Regression equation:</strong>
      </p>

      <p class="hw-equation">
        X̂ = ${format(aXY)}
        ${bXY < 0 ? "-" : "+"}
        ${format(Math.abs(bXY))} Y
      </p>
    `;

    // Verify r² = bYX * bXY.
    const rSquared = r * r;
    const tolerance = 1e-10;

    const squaredVerified =
      Math.abs(rSquared - product) < tolerance;

    const signedVerified =
      Math.abs(r - signedGeometricMean) < tolerance;

    document.getElementById("verification-result").innerHTML = `
      <p>
        <strong>Slope Y on X:</strong>
        ${format(bYX)}
      </p>

      <p>
        <strong>Slope X on Y:</strong>
        ${format(bXY)}
      </p>

      <p>
        <strong>Product of slopes:</strong>
        ${format(product)}
      </p>

      <p>
        <strong>Squared correlation (r²):</strong>
        ${format(rSquared)}
      </p>

      <p>
        <strong>Geometric mean:</strong>
        ${format(geometricMean)}
      </p>

      <p>
        <strong>Signed geometric mean:</strong>
        ${format(signedGeometricMean)}
      </p>

      <p>
        <strong>Pearson r:</strong>
        ${format(r)}
      </p>

      <p class="hw-interpretation">
        ${squaredVerified && signedVerified
          ? "Verified: the product of the two regression " +
            "slopes equals r², and their signed geometric " +
            "mean equals the Pearson correlation coefficient."
          : "The numerical verification was not satisfied " +
            "within the selected tolerance."}
      </p>
    `;

    document.getElementById("results").hidden = false;
    document.getElementById("verification-section").hidden = false;
  }

  function runAnalysis() {
    errorElement.textContent = "";

    document.getElementById("results").hidden = true;
    document.getElementById("verification-section").hidden = true;

    try {
      const data = parseDataset(datasetInput.value);
      const stats = calculateStatistics(data);

      displayResults(data, stats);

    } catch (error) {
      errorElement.textContent = error.message;
    }
  }

  calculateButton.addEventListener("click", runAnalysis);

  // Calculate initial results.
  runAnalysis();
});
