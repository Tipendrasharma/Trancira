export function rawBodySaver(req, res, buffer) {

    if (buffer?.length) {

        req.rawBody = buffer;

    }

}