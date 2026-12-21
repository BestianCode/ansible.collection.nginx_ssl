// Inspect only request bodies that Nginx has already buffered in memory.
function metadata(r) {
    if (r.method !== 'POST') {
        return JSON.stringify({ outcome: 'not_post' });
    }

    const body = r.rawVariables.request_body;
    if (!body || body.length === 0) {
        return JSON.stringify({ outcome: 'body_unavailable' });
    }
    if (body.length > 16 * 1024) {
        return JSON.stringify({ outcome: 'body_too_large' });
    }

    let payload;
    try {
        payload = JSON.parse(body.toString('utf8'));
    } catch (error) {
        return JSON.stringify({ outcome: 'invalid_json' });
    }

    const requests = Array.isArray(payload) ? payload : [payload];
    const methods = [];
    for (let index = 0; index < requests.length; index += 1) {
        const request = requests[index];
        if (request && request.jsonrpc === '2.0' && typeof request.method === 'string'
                && /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(request.method)
                && methods.indexOf(request.method) === -1) {
            methods.push(request.method);
            if (methods.length === 8) {
                break;
            }
        }
    }

    return JSON.stringify({
        outcome: methods.length ? 'parsed' : 'no_rpc_method',
        batch_size: requests.length,
        methods: methods,
    });
}

export default { metadata };
