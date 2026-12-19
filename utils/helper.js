import dns from "node:dns/promises";
import net from "node:net";
import ipaddr from "ipaddr.js";

const isPublicIp = (ip) => {
    try {
        return ipaddr.parse(ip).range() === "unicast";
    } catch {
        return false;
    }
};

export const validateUrl = async (url) => {
    try {
        const parsedUrl = new URL(url);

        // Allow only HTTP and HTTPS
        if (!["http:", "https:"].includes(parsedUrl.protocol)) {
            return {
                valid: false,
                message: "Only HTTP and HTTPS URLs are allowed",
            };
        }

        // Reject embedded credentials
        if (parsedUrl.username || parsedUrl.password) {
            return {
                valid: false,
                message: "Credentials in URLs are not allowed",
            };
        }

        const hostname = parsedUrl.hostname.toLowerCase();

        // Block local hostnames
        if (
            hostname === "localhost" ||
            hostname.endsWith(".localhost") ||
            hostname.endsWith(".local")
        ) {
            return {
                valid: false,
                message: "Local URLs are not allowed",
            };
        }

        // Check direct IP addresses
        if (net.isIP(hostname)) {
            if (!isPublicIp(hostname)) {
                return {
                    valid: false,
                    message: "Private or reserved IP addresses are not allowed",
                };
            }
        } else {
            // Resolve hostname and check for private/reserved IPs
            const addresses = await dns.lookup(hostname, {
                all: true,
                verbatim: true,
            });

            if (
                !addresses.length ||
                !addresses.every(({ address }) => isPublicIp(address))
            ) {
                return {
                    valid: false,
                    message: "URL points to an unsafe host",
                };
            }
        }

        return {
            valid: true,
            normalizedUrl: parsedUrl.href,
        };
    } catch {
        return {
            valid: false,
            message: "Invalid URL",
        };
    }
};