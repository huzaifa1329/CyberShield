
import { spawn } from "node:child_process";
import net from "node:net";
import { env } from "../config/env.js";

const SCAN_TIMEOUT = 30000;

const ALLOWED_PORTS = [
  21, 22, 25, 53,
  80, 110, 143, 443,
  445, 3306, 3389, 5432,
  8080, 8443, 9200, 27017,
];

const COMMON_SERVICES = {
  21: "FTP",
  22: "SSH",
  25: "SMTP",
  53: "DNS",
  80: "HTTP",
  110: "POP3",
  143: "IMAP",
  443: "HTTPS",
  445: "SMB",
  3306: "MySQL",
  3389: "RDP",
  5432: "PostgreSQL",
  8080: "HTTP-Proxy",
  8443: "HTTPS-Alt",
  9200: "Elasticsearch",
  27017: "MongoDB",
};

function parseNmapOutput(output) {
  const ports = [];
  const portPattern = /(\d+)\/(open|closed|filtered)\/tcp\/\/([^/]*)\//g;

  for (const match of output.matchAll(portPattern)) {
    const port = Number(match[1]);

    if (match[2] === "open") {
      ports.push({
        port,
        protocol: "TCP",
        state: "OPEN",
        service:
          match[3] ||
          COMMON_SERVICES[port] ||
          "Unknown",
      });
    }
  }

  return ports;
}

export function scanNetwork(records) {
  return new Promise((resolve, reject) => {
    if (!Array.isArray(records) || records.length === 0) {
      return reject(new Error("No validated IP address is available."));
    }

    // Use only an address already validated by website.scanner.js.
    const address = records[0].address;

    if (!address || !net.isIP(address)) {
      return reject(new Error("Invalid validated IP address."));
    }

    const args = [
      "-sT",
      "-Pn",
      "-n",
      "-T3",
      "--max-retries", "1",
      "--host-timeout", "25s",
      "-p", ALLOWED_PORTS.join(","),
      "-oG", "-",
      address,
    ];

    let output = "";
    let errorOutput = "";
    let settled = false;

    const finish = (callback, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      callback(value);
    };

    const child = spawn(env.NMAP_PATH, args, {
      shell: false,
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    });

    const timeout = setTimeout(() => {
      child.kill();
      finish(
        reject,
        new Error("Nmap scan timed out.")
      );
    }, SCAN_TIMEOUT);

    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");

    child.stdout.on("data", (chunk) => {
      output += chunk;
    });

    child.stderr.on("data", (chunk) => {
      errorOutput += chunk;
    });

    child.on("error", (error) => {
      finish(
        reject,
        new Error(`Unable to start Nmap: ${error.message}`)
      );
    });

    child.on("close", (code) => {
      if (code !== 0) {
        return finish(
          reject,
          new Error(
            errorOutput.trim() || `Nmap exited with code ${code}.`
          )
        );
      }

      const openPorts = parseNmapOutput(output);

      finish(resolve, {
        status: "COMPLETED",
        scannedHost: address,
        scannedPorts: ALLOWED_PORTS,
        openPorts,
        openPortCount: openPorts.length,
      });
    });
  });
}
