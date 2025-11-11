document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('regression-canvas');
    if (!canvas) {
        console.error("No se pudo encontrar el elemento canvas.");
        return;
    }
    const ctx = canvas.getContext('2d');
    
    const canvasContainer = canvas.parentElement;
    let canvasWidth = canvasContainer.clientWidth;
    let canvasHeight = canvasWidth * 0.75; // Proporción 4:3
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;

    const eqEl = document.getElementById('equation');
    const r2El = document.getElementById('r-squared');
    const b0El = document.getElementById('intercept');
    const b1El = document.getElementById('slope');
    const nEl = document.getElementById('n-points');
    const clearBtn = document.getElementById('clear-button');
    const showResidualsEl = document.getElementById('show-residuals');

    let points = [];
    let regressionStats = {};

    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(10, canvas.height - 10);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(10, canvas.height - 10);
        ctx.lineTo(canvas.width, canvas.height - 10);
        ctx.stroke();

        ctx.fillStyle = '#3b82f6';
        points.forEach(p => {
            const canvasCoords = toCanvasCoords(p);
            ctx.beginPath();
            ctx.arc(canvasCoords.x, canvasCoords.y, 5, 0, 2 * Math.PI);
            ctx.fill();
        });

        if (points.length >= 2) {
            const stats = regressionStats;
            
            const x0 = 0;
            const y0 = stats.b0 + stats.b1 * x0;
            const x1 = 100;
            const y1 = stats.b0 + stats.b1 * x1;

            const start = toCanvasCoords({ x: x0, y: y0 });
            const end = toCanvasCoords({ x: x1, y: y1 });

            ctx.strokeStyle = '#2563eb';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(start.x, start.y);
            ctx.lineTo(end.x, end.y);
            ctx.stroke();

            if (showResidualsEl.checked) {
                ctx.strokeStyle = '#ef4444';
                ctx.lineWidth = 1;
                ctx.setLineDash([2, 2]);
                points.forEach(p => {
                    const yPred = stats.b0 + stats.b1 * p.x;
                    const actual = toCanvasCoords(p);
                    const predicted = toCanvasCoords({ x: p.x, y: yPred });
                    
                    ctx.beginPath();
                    ctx.moveTo(actual.x, actual.y);
                    ctx.lineTo(predicted.x, predicted.y);
                    ctx.stroke();
                });
                ctx.setLineDash([]);
            }
        }
    }

    function calculateOLS() {
        if (points.length < 2) {
            regressionStats = {};
            updateStatsUI();
            return;
        }

        let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0;
        const n = points.length;

        points.forEach(p => {
            sumX += p.x;
            sumY += p.y;
            sumXY += p.x * p.y;
            sumX2 += p.x * p.x;
            sumY2 += p.y * p.y;
        });

        const meanX = sumX / n;
        const meanY = sumY / n;

        const denominator = (sumX2 - n * meanX * meanX);
        if (Math.abs(denominator) < 1e-10) { 
            regressionStats = {};
            updateStatsUI();
            return; 
        }

        const b1 = (sumXY - n * meanX * meanY) / denominator;
        const b0 = meanY - b1 * meanX;

        let ssTotal = 0;
        let ssResidual = 0;

        points.forEach(p => {
            const yPred = b0 + b1 * p.x;
            ssTotal += (p.y - meanY) * (p.y - meanY);
            ssResidual += (p.y - yPred) * (p.y - yPred);
        });

        const rSquared = (Math.abs(ssTotal) < 1e-10) ? 1 : 1 - (ssResidual / ssTotal);

        regressionStats = { b0, b1, rSquared, n };
        updateStatsUI();
    }

    function updateStatsUI() {
        const stats = regressionStats;
        if (stats.n) {
            eqEl.textContent = `y = ${stats.b0.toFixed(2)} + ${stats.b1.toFixed(2)}x`;
            r2El.textContent = stats.rSquared.toFixed(4);
            b0El.textContent = stats.b0.toFixed(4);
            b1El.textContent = stats.b1.toFixed(4);
            nEl.textContent = stats.n;
        } else {
            eqEl.textContent = 'y = ...';
            r2El.textContent = '...';
            b0El.textContent = '...';
            b1El.textContent = '...';
            nEl.textContent = points.length;
        }
    }

    const padding = 20;

    function toDataCoords(event) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = 100 / (canvas.width - 2 * padding);
        const scaleY = 100 / (canvas.height - 2 * padding);
        
        let x = (event.clientX - rect.left - padding) * scaleX;
        let y = (canvas.height - (event.clientY - rect.top) - padding) * scaleY;

        x = Math.max(0, Math.min(100, x));
        y = Math.max(0, Math.min(100, y));

        return { x, y };
    }

    function toCanvasCoords(dataPoint) {
        const scaleX = (canvas.width - 2 * padding) / 100;
        const scaleY = (canvas.height - 2 * padding) / 100;
        
        const x = (dataPoint.x * scaleX) + padding;
        const y = canvas.height - (dataPoint.y * scaleY) - padding;
        
        return { x, y };
    }

    canvas.addEventListener('click', (e) => {
        const dataPoint = toDataCoords(e);
        points.push(dataPoint);
        calculateOLS();
        draw();
    });

    clearBtn.addEventListener('click', () => {
        points = [];
        regressionStats = {};
        updateStatsUI();
        draw();
    });

    showResidualsEl.addEventListener('change', () => {
        draw();
    });

    window.addEventListener('resize', () => {
        canvasWidth = canvasContainer.clientWidth;
        canvasHeight = canvasWidth * 0.75;
        canvas.width = canvasWidth;
        canvas.height = canvasHeight;
        draw();
    });

    draw();
    updateStatsUI();
});