"use strict";

document.addEventListener("DOMContentLoaded", () => {

  const $ = id => document.getElementById(id);

  const sum = a => a.reduce((s, v) => s + v, 0);
  const mean = a => sum(a) / a.length;

  const fmt = x =>
    Number.isFinite(x) ? x.toFixed(4) : "undefined";

  // ==========================================
  // GRAPH UTILITIES
  // ==========================================

  function axes(id, xmin, xmax, ymin, ymax, xlabel, ylabel) {

    const canvas = $(id);
    const c = canvas.getContext("2d");

    const w = canvas.width;
    const h = canvas.height;

    const l = 75;
    const r = w - 20;
    const t = 18;
    const b = h - 48;

    const X = x =>
      l + (x - xmin) / (xmax - xmin) * (r - l);

    const Y = y =>
      b - (y - ymin) / (ymax - ymin) * (b - t);

    c.clearRect(0, 0, w, h);

    c.font = "13px Arial";
    c.fillStyle = "#263c59";
    c.strokeStyle = "#dce2ea";

    for (let i = 0; i <= 5; i++) {

      const x = xmin + (xmax - xmin) * i / 5;
      const y = ymin + (ymax - ymin) * i / 5;

      c.beginPath();
      c.moveTo(l, Y(y));
      c.lineTo(r, Y(y));
      c.stroke();

      c.textAlign = "right";
      c.fillText(Number(y.toPrecision(3)), l - 7, Y(y) + 4);

      c.textAlign = "center";
      c.fillText(Number(x.toPrecision(3)), X(x), b + 17);
    }

    c.strokeStyle = "#263c59";

    c.beginPath();
    c.moveTo(l, t);
    c.lineTo(l, b);
    c.lineTo(r, b);
    c.stroke();

    c.fillText(xlabel, (l + r) / 2, h - 8);

    c.save();
    c.translate(15, (t + b) / 2);
    c.rotate(-Math.PI / 2);
    c.fillText(ylabel, 0, 0);
    c.restore();

    return { c, X, Y };
  }

  function line(plot, points, color) {

    const { c, X, Y } = plot;

    c.strokeStyle = color;
    c.lineWidth = 2;

    c.beginPath();

    points.forEach(([x, y], i) => {
      if (i === 0) {
        c.moveTo(X(x), Y(y));
      } else {
        c.lineTo(X(x), Y(y));
      }
    });

    c.stroke();
    c.lineWidth = 1;
  }

  function clear(id) {

    const canvas = $(id);

    canvas.getContext("2d").clearRect(
      0, 0, canvas.width, canvas.height
    );
  }

  // ==========================================
  // HISTOGRAM AND THEORETICAL DENSITY
  // ==========================================

  function histogram(id, data, pdf, theoreticalMax) {

    const max = Math.max(
      theoreticalMax,
      data.reduce((a, b) => Math.max(a, b), 0)
    );

    const bins = 40;
    const dx = max / bins;

    const counts = Array(bins).fill(0);

    data.forEach(v => {

      const index = Math.min(
        bins - 1,
        Math.floor(v / dx)
      );

      counts[index]++;
    });

    // Normalize frequencies to probability densities

    const density = counts.map(
      v => v / (data.length * dx)
    );

    const curve = Array.from(
      { length: 501 },
      (_, i) => {
        const x = max * i / 500;
        return [x, pdf(x)];
      }
    );

    const ymax = 1.1 * Math.max(
      ...density,
      ...curve.map(p => p[1])
    );

    const plot = axes(
      id, 0, max, 0, ymax, "Time", "Density"
    );

    const { c, X, Y } = plot;

    c.fillStyle = "#91b2d8";

    density.forEach((v, i) => {

      c.fillRect(
        X(i * dx),
        Y(v),
        Math.max(0, X(dx) - X(0) - 1),
        Y(0) - Y(v)
      );
    });

    // Theoretical probability density

    line(plot, curve, "#b83c3c");
  }

  // ==========================================
  // EXERCISE 1 — POISSON PROCESS
  // ==========================================

  function exponential(rate) {

    const u = Math.random();

    return -Math.log1p(-u) / rate;
  }

  function factorial(n) {

    let result = 1;

    for (let i = 2; i <= n; i++) {
      result *= i;
    }

    return result;
  }

  function exponentialPDF(t, rate) {

    if (t < 0) return 0;

    return rate * Math.exp(-rate * t);
  }

  function gammaPDF(t, rate, k) {

    if (t < 0) return 0;

    return (
      rate *
      Math.pow(rate * t, k - 1) *
      Math.exp(-rate * t) /
      factorial(k - 1)
    );
  }

  function statistics(data) {

    const mu = mean(data);

    const variance = mean(
      data.map(v => (v - mu) ** 2)
    );

    return {
      mean: mu,
      variance: variance
    };
  }

  function simulate() {

    try {

      const rate = Number($("rate").value);
      const k = Number($("order").value);
      const m = Number($("runs").value);

      if (
        !(rate >= 0.01 && rate <= 100) ||
        !Number.isInteger(k) ||
        k < 1 || k > 50 ||
        !Number.isInteger(m) ||
        m < 100 || m > 20000
      ) {

        throw new Error(
          "Enter a rate between 0.01 and 100, " +
          "an arrival index between 1 and 50, " +
          "and 100–20000 trajectories."
        );
      }

      const waits = [];
      const arrivals = [];
      const path = [];

      // Generate independent trajectories

      for (let j = 0; j < m; j++) {

        let t = 0;

        for (let i = 0; i < k; i++) {

          const w = exponential(rate);

          waits.push(w);

          t += w;

          if (j === 0) {
            path.push(t);
          }
        }

        // Record the kth arrival time

        arrivals.push(t);
      }

      // Sample counting process N(t), stopped at T_k

      const end = path[k - 1];

      const steps = [[0, 0]];

      path.forEach((t, i) => {

        steps.push([t, i]);
        steps.push([t, i + 1]);

      });

      line(
        axes(
          "trajectory",
          0, end,
          0, k,
          "Time", "N(t)"
        ),
        steps,
        "#315d91"
      );

      // Empirical and theoretical interarrival times

      histogram(
        "waiting",
        waits,
        t => exponentialPDF(t, rate),
        5 / rate
      );

      // Empirical and theoretical arrival times

      histogram(
        "arrival",
        arrivals,
        t => gammaPDF(t, rate, k),
        (k + 5 * Math.sqrt(k)) / rate
      );

      // Empirical moments

      const waitingStats = statistics(waits);
      const arrivalStats = statistics(arrivals);

      // Theoretical moments

      const theoreticalWaitingMean = 1 / rate;

      const theoreticalWaitingVariance =
        1 / rate ** 2;

      const theoreticalArrivalMean = k / rate;

      const theoreticalArrivalVariance =
        k / rate ** 2;

      $("sim-result").innerHTML = `

        <div class="hw-table-wrap">

          <table class="hw-table">

            <thead>
              <tr>
                <th>Distribution</th>
                <th>Empirical mean</th>
                <th>Theoretical mean</th>
                <th>Empirical variance</th>
                <th>Theoretical variance</th>
              </tr>
            </thead>

            <tbody>

              <tr>
                <td>Interarrival times</td>
                <td>${fmt(waitingStats.mean)}</td>
                <td>${fmt(theoreticalWaitingMean)}</td>
                <td>${fmt(waitingStats.variance)}</td>
                <td>${fmt(theoreticalWaitingVariance)}</td>
              </tr>

              <tr>
                <td>Arrival times</td>
                <td>${fmt(arrivalStats.mean)}</td>
                <td>${fmt(theoreticalArrivalMean)}</td>
                <td>${fmt(arrivalStats.variance)}</td>
                <td>${fmt(theoreticalArrivalVariance)}</td>
              </tr>

            </tbody>

          </table>

        </div>

        <p>Generated interarrival times: ${waits.length}</p>
        <p>Generated kth arrival times: ${arrivals.length}</p>

      `;

      $("sim-error").textContent = "";

    } catch (e) {

      $("sim-error").textContent = e.message;
      $("sim-result").textContent = "";

      ["trajectory", "waiting", "arrival"].forEach(clear);
    }
  }

  // ==========================================
  // EXERCISE 2 — QUADRATIC REGRESSION
  // ==========================================

  function dot(a, b) {

    return sum(a.map((v, i) => v * b[i]));
  }

  function coefficientOfDetermination(y, fitted) {

    const my = mean(y);

    const sse = sum(
      y.map((v, i) => (v - fitted[i]) ** 2)
    );

    const sst = sum(
      y.map(v => (v - my) ** 2)
    );

    return 1 - sse / sst;
  }

  function pearsonSquared(x, y) {

    const mx = mean(x);
    const my = mean(y);

    const dx = x.map(v => v - mx);
    const dy = y.map(v => v - my);

    const sxx = dot(dx, dx);
    const syy = dot(dy, dy);
    const sxy = dot(dx, dy);

    if (sxx === 0 || syy === 0) {
      return NaN;
    }

    return sxy ** 2 / (sxx * syy);
  }

  function regress() {

    try {

      // Read the dataset

      const pairs = $("dataset").value
        .trim()
        .split(/\r?\n/)
        .filter(s => s.trim())
        .map((s, i) => {

          const values = s.split(",");

          if (
            values.length !== 2 ||
            values.some(v =>
              !v.trim() ||
              !Number.isFinite(Number(v))
            )
          ) {

            throw new Error(
              `Invalid observation on line ${i + 1}.`
            );
          }

          return values.map(Number);
        });

      const x = pairs.map(p => p[0]);
      const y = pairs.map(p => p[1]);

      if (new Set(x).size < 3) {

        throw new Error(
          "Enter at least three distinct X values."
        );
      }

      const mx = mean(x);
      const my = mean(y);

      // Center and scale X for numerical stability

      const scale = Math.max(
        ...x.map(v => Math.abs(v - mx))
      );

      const u = x.map(v => (v - mx) / scale);

      const dy = y.map(v => v - my);

      const sst = dot(dy, dy);

      if (
        !(sst > 0) ||
        !Number.isFinite(sst) ||
        !Number.isFinite(scale)
      ) {

        throw new Error(
          "The dependent variable must have " +
          "positive finite variance."
        );
      }

      // Linear regression

      const uu = dot(u, u);

      const linearSlope = dot(u, dy) / uu;

      const linear = v =>
        my + linearSlope * (v - mx) / scale;

      // Quadratic regression
      // Orthogonalize the quadratic predictor

      const q = u.map(v => v ** 2);
      const mq = mean(q);

      const d = dot(u, q) / uu;

      const z = q.map(
        (v, i) => v - mq - d * u[i]
      );

      const zz = dot(z, z);

      if (!(zz > 1e-14)) {

        throw new Error(
          "The quadratic predictor is numerically singular."
        );
      }

      // Coefficients in the scaled coordinate system

      const c = dot(z, dy) / zz;

      const b = linearSlope - c * d;

      const a = my - c * mq;

      const quadratic = v => {

        const t = (v - mx) / scale;

        return a + b * t + c * t ** 2;
      };

      // Convert to the original coordinate system

      const A =
        a - b * mx / scale +
        c * (mx / scale) ** 2;

      const B =
        b / scale -
        2 * c * mx / scale ** 2;

      const C = c / scale ** 2;

      const linearA =
        my - linearSlope * mx / scale;

      const linearB = linearSlope / scale;

      // Predicted values

      const linearFitted = x.map(linear);

      const quadraticFitted = x.map(quadratic);

      // Coefficients of determination

      const linearR2 = coefficientOfDetermination(
        y, linearFitted
      );

      const quadraticR2 = coefficientOfDetermination(
        y, quadraticFitted
      );

      // Pearson correlations

      const rXY2 = pearsonSquared(x, y);

      const rYFitted2 = pearsonSquared(
        y, quadraticFitted
      );

      // Regression graph

      const xmin = Math.min(...x);
      const xmax = Math.max(...x);

      const grid = Array.from(
        { length: 301 },
        (_, i) => xmin + (xmax - xmin) * i / 300
      );

      const allValues = [
        ...y,
        ...grid.map(linear),
        ...grid.map(quadratic)
      ];

      const ymin = Math.min(...allValues);
      const ymax = Math.max(...allValues);

      const padding = (ymax - ymin) * 0.08;

      const plot = axes(
        "regression",
        xmin,
        xmax,
        ymin - padding,
        ymax + padding,
        "X",
        "Y"
      );

      // Linear regression line

      line(
        plot,
        grid.map(v => [v, linear(v)]),
        "#315d91"
      );

      // Quadratic regression curve

      line(
        plot,
        grid.map(v => [v, quadratic(v)]),
        "#b83c3c"
      );

      // Observations

      plot.c.fillStyle = "#263c59";

      pairs.forEach(([v, w]) => {

        plot.c.beginPath();

        plot.c.arc(
          plot.X(v),
          plot.Y(w),
          4,
          0,
          2 * Math.PI
        );

        plot.c.fill();
      });

      // Numerical results

      $("reg-result").innerHTML = `

        <h4>Linear Regression</h4>

        <p>
          \\[
            \\hat{y}=${fmt(linearA)}
            +(${fmt(linearB)})x
          \\]
        </p>

        <h4>Quadratic Regression</h4>

        <p>
          \\[
            \\hat{y}=${fmt(A)}
            +(${fmt(B)})x
            +(${fmt(C)})x^2
          \\]
        </p>

        <div class="hw-table-wrap">

          <table class="hw-table">

            <thead>
              <tr>
                <th>Statistic</th>
                <th>Value</th>
              </tr>
            </thead>

            <tbody>

              <tr>
                <td>Linear R²</td>
                <td>${fmt(linearR2)}</td>
              </tr>

              <tr>
                <td>Quadratic R²</td>
                <td>${fmt(quadraticR2)}</td>
              </tr>

              <tr>
                <td>Pearson r(X,Y)²</td>
                <td>${fmt(rXY2)}</td>
              </tr>

              <tr>
                <td>Pearson r(Y,Ŷ)²</td>
                <td>${fmt(rYFitted2)}</td>
              </tr>

              <tr>
                <td>Increase in R²</td>
                <td>${fmt(quadraticR2 - linearR2)}</td>
              </tr>

            </tbody>

          </table>

        </div>

      `;

      // Render dynamically generated mathematical formulas

      if (window.MathJax && MathJax.typesetPromise) {

        MathJax.typesetPromise([
          $("reg-result")
        ]).catch(console.error);
      }

      $("reg-error").textContent = "";

    } catch (e) {

      $("reg-error").textContent = e.message;
      $("reg-result").textContent = "";

      clear("regression");
    }
  }

  // ==========================================
  // EVENT LISTENERS
  // ==========================================

  $("simulate").addEventListener(
    "click", simulate
  );

  $("calculate").addEventListener(
    "click", regress
  );

  $("parabola").addEventListener("click", () => {

    $("dataset").value =
      "-2,4\n-1,1\n0,0\n1,1\n2,4";

    regress();
  });

  // Initial execution

  simulate();
  regress();

});