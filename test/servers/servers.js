// port: container port of the server, stopped: what it answers when the app is down,
// passCodes: codes whose page cannot be replaced, the app's own answer goes through,
// hugeHeader: status for 60 kB of cookies, when the page can be replaced,
// check: the server's own config validator, run inside the running container
export const servers = {
  nginx: { version: '1.30.9', port: 80, stopped: 502, check: 'nginx -t', passCodes: [408], hugeHeader: 431 },
};
