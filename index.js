const eseInput = document.getElementById("eseInput");
const eseSubmit = document.getElementById("eseSubmit");
const eseOutput = document.getElementById("eseOutput");

const colourBtn = document.getElementById("colourBtn");
const outputColour = document.getElementById("outputColour");
const colourPreview = document.getElementById("colourPreview");
const copyButton = document.getElementById("copyButton");

const coord1 = document.getElementById("coord1");
const coord2 = document.getElementById("coord2");
const coord3 = document.getElementById("coord3");
const coord4 = document.getElementById("coord4");
const interButton = document.getElementById("interButton");
const intersection = document.getElementById("intersection");
const copyInterButton = document.getElementById("copyInterButton");

const formatSelect = document.getElementById("formatSelect");
const inputCoord = document.getElementById("inputCoord");
const outputCoord = document.getElementById("outputCoord");
const copyCoordButton = document.getElementById("copyCoordButton");


function copyColour() {
  var copyTextMsg = document.getElementById("copyTextMsg");
  var colourText = document.getElementById("outputColour").textContent;

  navigator.clipboard.writeText(colourText).then(() => {
    copyTextMsg.textContent = "Copied!";
    setTimeout(() => (copyTextMsg.textContent = ""), 1500);
  });
}

if (eseSubmit) {
  eseSubmit.onclick = function() {
    let value = eseInput.value;

    if (!value) {
      eseOutput.textContent =
        "Please write something in the box above first.";
    } else {
      let eseItems = value.split(":");
      eseItems = JSON.stringify(eseItems).replaceAll('","', '", "');
      eseOutput.textContent = eseItems;
    }
  };
}

if (colourBtn) {
  const toHex = (v) => v.toString(16).padStart(2, "0");
  const allChars = "0123456789ABCDEF";
  let hexColour;

  colourBtn.onclick = function () {
    const colourSelected = document.querySelector('input[name="color"]:checked');

    if (colourSelected) {
      if (colourSelected.value === "red") {
        const rr = Math.floor(150 + Math.random() * 105);
        const rg = Math.floor(Math.random() * 80);
        const rb = Math.floor(Math.random() * 80);
        hexColour = `#${toHex(rr)}${toHex(rg)}${toHex(rb)}`;
      }
      else if (colourSelected.value === "blue") {
        const br = Math.floor(Math.random() * 80);
        const bg = Math.floor(Math.random() * 80);
        const bb = Math.floor(150 + Math.random() * 105);
        hexColour = `#${toHex(br)}${toHex(bg)}${toHex(bb)}`;
      }
      else if (colourSelected.value === "green") {
        const gr = Math.floor(Math.random() * 80);
        const gg = Math.floor(150 + Math.random() * 105);
        const gb = Math.floor(Math.random() * 80);
        hexColour = `#${toHex(gr)}${toHex(gg)}${toHex(gb)}`;
      }
      else {
        hexColour = "#";
        for (let i = 0; i < 6; i++) {
          hexColour += allChars[Math.floor(Math.random() * 16)];
        }
      }
    } 

    outputColour.textContent = hexColour;
    colourPreview.style.backgroundColor = hexColour;
    copyButton.style.display = "inline-block";
  }
};



if (interButton) {
  interButton.onclick = function () {
    function parseCoord(input) {
      if (!input) return null;
      const parts = input.split(",").map((s) => parseFloat(s.trim()));
      if (parts.length !== 2 || parts.some((n) => Number.isNaN(n))) return null;
      return { lat: parts[0], lon: parts[1] };
    }

    const p1 = parseCoord(coord1.value);
    const p2 = parseCoord(coord2.value);
    const p3 = parseCoord(coord3.value);
    const p4 = parseCoord(coord4.value);

    if (!p1 || !p2 || !p3 || !p4) {
      intersection.textContent =
        "Please enter all coordinates in the format: lat, lon";
      return;
    }

    const point = getLineIntersectionGreatCircle(p1, p2, p3, p4);

    if (point) {
      intersection.textContent = `Intersection: ${point.lat.toFixed(10)}, ${point.lon.toFixed(10)}`;
      copyInterButton.style.display ="inline-block";
    } else {
      intersection.textContent = "No intersection within the line segments.";
    }
  };
}


const toRad = (deg) => (deg * Math.PI) / 180;
const toDeg = (rad) => (rad * 180) / Math.PI;

function latLonToVec(p) {
  const g = toRad(p.lat);
  const h = toRad(p.lon);
  const x = Math.cos(g) * Math.cos(h);
  const y = Math.cos(g) * Math.sin(h);
  const z = Math.sin(g);
  return [x, y, z];
}

function vecToLatLon(v) {
  const [x, y, z] = v;
  const r = Math.hypot(x, y, z);
  const g = Math.asin(z / r);
  const h = Math.atan2(y, x);
  return { lat: toDeg(g), lon: toDeg(h) };
}

function cross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function norm(a) {
  const n = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / n, a[1] / n, a[2] / n];
}

function centralAngle(a, b) {
  const c = cross(a, b);
  return Math.atan2(Math.hypot(c[0], c[1], c[2]), dot(a, b));
}

function onSegmentGreatCircle(a, b, x, tolRad = 1e-6) {
  const angAB = centralAngle(a, b);
  const angAX = centralAngle(a, x);
  const angXB = centralAngle(x, b);
  return Math.abs(angAX + angXB - angAB) <= tolRad;
}

function getLineIntersectionGreatCircle(p1, p2, p3, p4) {
  const A = latLonToVec(p1);
  const B = latLonToVec(p2);
  const C = latLonToVec(p3);
  const D = latLonToVec(p4);

  const n1 = cross(A, B);
  const n2 = cross(C, D);

  const n1norm = Math.hypot(...n1),
    n2norm = Math.hypot(...n2);
  if (n1norm < 1e-12 || n2norm < 1e-12) return null;

  const ip1 = norm(cross(n1, n2));
  const ip2 = [-ip1[0], -ip1[1], -ip1[2]];

  const candidates = [ip1, ip2];
  for (const cand of candidates) {
    if (onSegmentGreatCircle(A, B, cand) && onSegmentGreatCircle(C, D, cand)) {
      return vecToLatLon(cand);
    }
  }

  return null;
}

function copyInter() {
  var copyTextMsg = document.getElementById("copyTextMsgInter");
  var interText = document.getElementById("intersection").textContent;

  navigator.clipboard.writeText(interText.replace("Intersection: ", "")).then(() => {
    copyTextMsg.textContent = "Copied!";
    setTimeout(() => (copyTextMsg.textContent = ""), 1500);
  });
}

// --------------------------------------------------------------------------------------------

if (formatSelect) {

  function updateCoordinateConversion() {
    const lines = inputCoord.value.trim().split(/\n+/).map(l => l.trim()).filter(Boolean);

    if (lines.length === 0) {
      outputCoord.textContent = "";
      return;
    }

    const results = [];

    for (const line of lines) {
      const latLon = getLatLon(line);
      if (!latLon) {
        results.push(`Invalid: ${line}`);
        continue;
      }

      formatted = formatCoord(latLon);

      results.push(formatted || "Unsupported format");
    }
    outputCoord.textContent = results.join("\n");

    inputCoord.addEventListener("change", function() {
        if (outputCoord.value !== "" || outputCoord.value !== null) {
          copyCoordButton.style.display = "inline-block";
      }
    });
  }

  inputCoord.addEventListener("input", updateCoordinateConversion);
  formatSelect.addEventListener("change", updateCoordinateConversion);
}

function copyCoordOuput() {
  navigator.clipboard.writeText(outputCoord.value).then (() => {
    outputCoord.classList.add("flashBackground");

    setTimeout(() => {
      outputCoord.classList.remove("flashBackground");
    }, 500);
  })
}


function getLatLon(input) {
  input = input.trim().toUpperCase();
  console.log("DEBUG - Processing:", input);

  const patterns = [
    // GNG
    {
      regex: /([NS])(\d{2,3})\.(\d{2})\.(\d{2})\.(\d+)[\t ]+([EW])(\d{2,3})\.(\d{2})\.(\d{2})\.(\d+)/,
      handler: (m) => ({
        lat: [m[1], m[2], m[3], m[4], m[5]],
        lon: [m[6], m[7], m[8], m[9], m[10]],
      }),
    },
    // ESE
    {
      regex: /[A-Z]*[.,:;]*([NS])(\d{2,3})\.(\d{2})\.(\d{2})\.(\d+)[\t ]+([EW])(\d{2,3})\.(\d{2})\.(\d{2})\.(\d+)/,
      handler: (m) => ({
        lat: [m[1], m[2], m[3], m[4], m[5]],
        lon: [m[6], m[7], m[8], m[9], m[10]],
      }),
    },
    // Decimal
    {
      regex: /(-?\d+\.\d+)[,.:,]\s(-?\d+\.\d+)/,
      handler: (m) => ({
        lat: decimalToDMS(parseFloat(m[1]), false),
        lon: decimalToDMS(parseFloat(m[2]), true),
      }),
    },
    // DMS compact - 592653N 0183248E
    {
      regex: /(\d{2})(\d{2})(\d{2})([NS])\s+(\d{3})(\d{2})(\d{2})([EW])/,
      handler: (m) => ({
        lat: [m[4], m[1], m[2], m[3], "000"],
        lon: [m[8], m[5], m[6], m[7], "000"],
      }),
    },
    // VatGlasses
    {
      regex: /\["(-?)(\d{2})(\d{2})(\d{2})",\s"(-?)(\d{3})(\d{2})(\d{2})"\],?/,
      handler: (m) => ({
        lat: [(m[1] === "-") ? "S" : "N", m[2], m[3], m[4], "000"],
        lon: [(m[5] === "-") ? "S" : "N", m[6], m[7], m[8], "000"],
      }),
    },
  ];

  for (const p of patterns) {
    const match = input.match(p.regex);
    console.log("DEBUG - Testing pattern:", p.regex, "Match:", match);
    if (match) {
      console.log("DEBUG - Match found!");
      return p.handler(match);
    }
  }
  
  console.log("DEBUG - No pattern matched");
  return null;
}

function decimalToDMS(dd, isLon=false) {
  const dir = dd >= 0
    ? (isLon ? "E" : "N")
    : (isLon ? "W" : "S");

  const abs = Math.abs(dd);
  const deg = Math.floor(abs);
  const minFloat = (abs - deg) * 60;
  const min = Math.floor(minFloat);
  const secFloat = (minFloat - min) * 60;
  const sec = Math.floor(secFloat);
  const frac = Math.round((secFloat - sec) * 1000);

  return [
    dir,
    deg.toString().padStart(isLon ? 3 : 2, "0"),
    min.toString().padStart(2, "0"),
    sec.toString().padStart(2, "0"),
    frac.toString().padStart(3, "0"),
  ];
}

function dmsToDecimal(latLon) {
  const latDir = latLon.lat[0];
  const latDeg = parseInt(latLon.lat[1]);
  const latMin = parseInt(latLon.lat[2]);
  const latSec = parseInt(latLon.lat[3]);
  const latFrc = parseInt(latLon.lat[4]);
  
  const latDecimal = latDeg + latMin/60 + (latSec + latFrc/1000)/3600;
  const finalLat = latDir === 'S' ? -latDecimal : latDecimal;
  
  const lonDir = latLon.lon[0];
  const lonDeg = parseInt(latLon.lon[1]);
  const lonMin = parseInt(latLon.lon[2]);
  const lonSec = parseInt(latLon.lon[3]);
  const lonFrc = parseInt(latLon.lon[4]);
  
  const lonDecimal = lonDeg + lonMin/60 + (lonSec + lonFrc/1000)/3600;
  const finalLon = lonDir === 'W' ? -lonDecimal : lonDecimal;
  
  return `${finalLat.toFixed(15)}, ${finalLon.toFixed(15)}`;
}

function makeVatglassFormat(latLon) {
  const latDir = (latLon.lat[0] === "S") ? "-" : "";
  const latDeg = latLon.lat[1].replace(/^0/, "");
  const latMin = latLon.lat[2];

  const latSecFull = Number(`${latLon.lat[3]}.${latLon.lat[4]}`);
  const latSec = Math.round(latSecFull).toString().padStart(2, "0");

  const lonDir = (latLon.lon[0] === "W") ? "-" : "";
  const lonDeg = latLon.lon[1];
  const lonMin = latLon.lon[2];

  const lonSecFull = Number(`${latLon.lon[3]}.${latLon.lon[4]}`);
  const lonSec = Math.round(lonSecFull).toString().padStart(2, "0");

  return `["${latDir}${latDeg}${latMin}${latSec}", "${lonDir}${lonDeg}${lonMin}${lonSec}"],`;
}


function formatCoord(latLon) {
  const latDir = latLon.lat[0];
  const latDeg = latLon.lat[1];
  const latMin = latLon.lat[2];
  const latSec = latLon.lat[3];
  const latFrc = latLon.lat[4];

  const lonDir = latLon.lon[0];
  const lonDeg = latLon.lon[1];
  const lonMin = latLon.lon[2];
  const lonSec = latLon.lon[3];
  const lonFrc = latLon.lon[4];

  let coordinate;

  if (formatSelect.value === "GNG") {
    coordinate = `${latDir}${latDeg.padStart(3, "0")}.${latMin}.${latSec}.${latFrc}\t${lonDir}${lonDeg.padStart(3, "0")}.${lonMin}.${lonSec}.${lonFrc}`;
  } else if (formatSelect.value === "ESE") {
    coordinate = `COORD:${latDir}${latDeg.padStart(3, "0")}.${latMin}.${latSec}.${latFrc}:${lonDir}${lonDeg.padStart(3, "0")}.${lonMin}.${lonSec}.${lonFrc}`;
  } else if (formatSelect.value === "Decimal") {
    coordinate = dmsToDecimal(latLon);
  } else if (formatSelect.value === "VatGlasses") {
    coordinate = makeVatglassFormat(latLon);
  } else {
    return null;
  }

  return coordinate;
}