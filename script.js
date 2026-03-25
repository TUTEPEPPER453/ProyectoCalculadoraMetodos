let chartObj = null;
const INFO = { uni: "UNIVERSIDAD EMILIANO ZAPATA", carrera: "Ing. en Sistemas Computacionales" };

function setMetodo(m) {
    document.getElementById('titulo-metodo').innerText = m.toUpperCase();
    document.getElementById('config-panel').innerHTML = "";
    document.getElementById('data-panel').innerHTML = "";
    document.getElementById('output').innerHTML = `<div class='header-pro'><strong>${INFO.uni}</strong><br>${INFO.carrera}</div>`;
    document.getElementById('canvas-container').style.display = "none";
    if (chartObj) chartObj.destroy();

    if (m === 'simplex') {
        document.getElementById('config-panel').innerHTML = `Variables: <input type="number" id="v_c" value="2"> Restricciones: <input type="number" id="r_c" value="3"> <button onclick="uiSimplex()">Configurar</button>`;
    } else if (m === 'grafico') {
        document.getElementById('config-panel').innerHTML = `Restricciones: <input type="number" id="rg_c" value="2"> <button onclick="uiGrafico()">Configurar</button>`;
    }
}

function uiSimplex() {
    let v = parseInt(document.getElementById('v_c').value), r = parseInt(document.getElementById('r_c').value);
    let h = "<h4>Función Objetivo (Z)</h4>";
    for(let j=1; j<=v; j++) h += `x${j}: <input type="number" id="z_${j}" value="0"> `;
    h += "<h4>Restricciones</h4>";
    for(let i=1; i<=r; i++) {
        for(let j=1; j<=v; j++) h += `<input type="number" id="a_${i}_${j}" value="0">x${j} `;
        h += `<select id="op_${i}"><option value="<=">&le;</option><option value="=">=</option><option value=">=">&ge;</option></select> <input type="number" id="b_${i}" value="0"><br>`;
    }
    h += "<br><button onclick='runSimplex()'>Calcular Gran M</button>";
    document.getElementById('data-panel').innerHTML = h;
}

function runSimplex() {
    const v = parseInt(document.getElementById('v_c').value), r = parseInt(document.getElementById('r_c').value), M = 10000;
    let tCols = v + (2 * r) + 1, mat = Array.from({ length: r + 1 }, () => Array(tCols).fill(0));
    let nCols = [], base = [], zOrig = [];

    for (let j=0; j<v; j++) {
        let val = parseFloat(document.getElementById(`z_${j+1}`).value) || 0;
        nCols[j] = "x"+(j+1); zOrig[j] = val; mat[r][j] = val * -1;
    }
    for (let j=0; j<r; j++) nCols[v+j] = "s"+(j+1);
    for (let j=0; j<r; j++) nCols[v+r+j] = "R"+(j+1);
    nCols[tCols-1] = "Soluc";

    for (let i=0; i<r; i++) {
        mat[i][tCols-1] = parseFloat(document.getElementById(`b_${i+1}`).value)||0;
        for (let j=0; j<v; j++) mat[i][j] = parseFloat(document.getElementById(`a_${i+1}_${j+1}`).value)||0;
        let op = document.getElementById(`op_${i+1}`).value;
        if (op === "<=") { mat[i][v+i] = 1; base[i] = "s"+(i+1); }
        else if (op === ">=") { mat[i][v+i] = -1; mat[i][v+r+i] = 1; base[i] = "R"+(i+1); mat[r][v+r+i] = M; }
        else { mat[i][v+r+i] = 1; base[i] = "R"+(i+1); mat[r][v+r+i] = M; }
    }
    base[r] = "Z";

    for (let i=0; i<r; i++) {
        if (Math.abs(mat[r][v+r+i]) > 0.001) {
            let f = mat[r][v+r+i];
            for (let j=0; j<tCols; j++) mat[r][j] -= f * mat[i][j];
        }
    }

    let out = document.getElementById('output');
    out.innerHTML += renderTab(mat, nCols, base, "Tabla Inicial");

    let it = 0;
    while (it < 15) {
        let cP = -1, vP = -0.01;
        for (let j=0; j<tCols-1; j++) if (mat[r][j] < vP) { vP = mat[r][j]; cP = j; }
        if (cP === -1) break;

        let fP = -1, mR = Infinity;
        for (let i=0; i<r; i++) if (mat[i][cP] > 0.0001) {
            let ratio = mat[i][tCols-1] / mat[i][cP];
            if (ratio < mR) { mR = ratio; fP = i; }
        }
        if (fP === -1) break;

        base[fP] = nCols[cP];
        let pivo = mat[fP][cP];
        for (let j=0; j<tCols; j++) mat[fP][j] /= pivo;
        for (let i=0; i<=r; i++) if (i !== fP) {
            let f = mat[i][cP];
            for (let j=0; j<tCols; j++) mat[i][j] -= f * mat[fP][j];
        }
        it++;
        out.innerHTML += renderTab(mat, nCols, base, `Iteración ${it}: Entra ${nCols[cP]}`);
    }

    let zReal = 0;
    for(let j=0; j<v; j++) {
        let idx = base.indexOf("x"+(j+1));
        if(idx !== -1) zReal += zOrig[j] * mat[idx][tCols-1];
    }
    out.innerHTML += `<div class='final-res'>Z FINAL = ${zReal.toFixed(2)}</div>`;
}

function uiGrafico() {
    let r = parseInt(document.getElementById('rg_c').value);
    let h = "<h4>Z = c1x1 + c2x2</h4><input type='number' id='gc1' value='0'>x1 + <input type='number' id='gc2' value='0'>x2";
    h += "<h4>Restricciones</h4>";
    for(let i=1; i<=r; i++) {
        h += `R${i}: <input type='number' id='ga${i}' value='0'>x1 + <input type='number' id='gb${i}' value='0'>x2 `;
        h += `<select id='gop_${i}'><option value='<='>&le;</option><option value='>='>&ge;</option><option value='='>=</option></select> `;
        h += `<input type='number' id='gr${i}' value='0'><br>`;
    }
    h += "<br><button onclick='runGrafico()'>Graficar</button>";
    document.getElementById('data-panel').innerHTML = h;
}

function runGrafico() {
    document.getElementById('canvas-container').style.display = "block";
    let r = parseInt(document.getElementById('rg_c').value), c1 = parseFloat(document.getElementById('gc1').value)||0, c2 = parseFloat(document.getElementById('gc2').value)||0;
    let res = [];
    for(let i=1; i<=r; i++) res.push({a: parseFloat(document.getElementById(`ga${i}`).value)||0, b: parseFloat(document.getElementById(`gb${i}`).value)||0, op: document.getElementById(`gop_${i}`).value, c: parseFloat(document.getElementById(`gr${i}`).value)||0});
    
    let pts = [{x:0, y:0}];
    res.forEach(re => { if(re.a!==0) pts.push({x: re.c/re.a, y:0}); if(re.b!==0) pts.push({x:0, y: re.c/re.b}); });
    for(let i=0; i<res.length; i++) for(let j=i+1; j<res.length; j++) {
        let d = res[i].a*res[j].b - res[i].b*res[j].a;
        if(Math.abs(d)>1e-6) pts.push({x: (res[i].c*res[j].b - res[i].b*res[j].c)/d, y: (res[i].a*res[j].c - res[i].c*res[j].a)/d});
    }

    let fact = pts.filter(p => {
        if (p.x < -0.01 || p.y < -0.01) return false;
        return res.every(re => {
            let v = re.a*p.x + re.b*p.y;
            if(re.op === "<=") return v <= re.c + 0.01;
            if(re.op === ">=") return v >= re.c - 0.01;
            return Math.abs(v - re.c) < 0.01;
        });
    });

    if (fact.length > 2) {
        let cx = fact.reduce((a, b) => a + b.x, 0) / fact.length, cy = fact.reduce((a, b) => a + b.y, 0) / fact.length;
        fact.sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
    }

    let opt = fact.reduce((p, c) => (c1*c.x + c2*c.y > c1*p.x + c2*p.y) ? c : p, {x:0, y:0});
    let ds = res.map((re, idx) => ({ label: `R${idx+1}`, data: [{x: re.c/re.a||0, y:0}, {x:0, y: re.c/re.b||0}], showLine: true, borderColor: '#003366', pointRadius: 0 }));
    ds.push({ label: 'Área Factible', data: fact.length ? fact.concat(fact[0]) : [], showLine: true, backgroundColor: 'rgba(40,167,69,0.3)', fill: true, pointRadius: 2 });
    if(opt) ds.push({ label: 'Óptimo', data: [opt], pointRadius: 8, backgroundColor: 'gold', borderColor: 'black' });

    if(chartObj) chartObj.destroy();
    chartObj = new Chart(document.getElementById('mainChart'), { type:'scatter', data: {datasets: ds}, options: {scales:{x:{beginAtZero:true}, y:{beginAtZero:true}}}});
    document.getElementById('output').innerHTML += `<div class='final-res'>Z Máx: ${(c1*opt.x + c2*opt.y).toFixed(2)} en (${opt.x.toFixed(2)}, ${opt.y.toFixed(2)})</div>`;
}

function renderTab(m, h, b, t) {
    let html = `<div class="step-box"><strong>${t}</strong><table><tr><th>Base</th>`;
    h.forEach(n => html += `<th>${n}</th>`);
    html += "</tr>";
    m.forEach((f, i) => {
        html += `<tr><td>${b[i]}</td>`;
        f.forEach(v => html += `<td>${Math.abs(v) < 0.001 ? "0.00" : v.toFixed(2)}</td>`);
        html += "</tr>";
    });
    return html + "</table></div>";
}
