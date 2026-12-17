// MIT License

// Copyright (c) 2026 Stephan Cieszynski

const MISSING_KEYS = (k, p) =>
    `missing key(s): [${[...k.values()].join(",")}] at "/${p.join("/")}"`;

const INVALID_KEY = (k, p) => `invalid key: "${k}" at "/${p.join("/")}"`;

const WRONG_TYPE = (t, p) => `wrong type <${t}> at  "/${p.join("/")}"`;

const OBJECT_TYPES = [Array, Date, String, BigInt, Number, RegExp];

/**
 * @param {Object} data – the object to be validated
 * @param {Array} pattern - an array of rules to be checked against
 * @param {Array} path - is used only internally to indicate the location of the error in the object being tested
 * @returns undefined
 * @throws TypeError
 */
export const validate = (data, pattern, path = []) => {
    // First, check whether `data` is a standard type
    // and is allowed as a value
    switch (true) {
        case typeof data === "boolean" && pattern.includes(Boolean):
            return;
        case typeof data === "number" && pattern.includes(Number):
            return;
        case typeof data === "bigint" && pattern.includes(BigInt):
            return;
        case typeof data === "string" && pattern.includes(String):
            return;
        case ["boolean", "number", "bigint", "string"].includes(typeof data):
            throw new TypeError(WRONG_TYPE(typeof data, path));

        case data === null && !pattern.includes(null):
            throw new TypeError(WRONG_TYPE(null, path));

        case typeof data === "object":
            OBJECT_TYPES.forEach((type) => {
                if (data instanceof type && !pattern.includes(type)) {
                    throw new TypeError(WRONG_TYPE(type?.name, path));
                }
            });
    }

    // If the data is an array, we won't go 
    // into detail about its structure.
    if (Array.isArray(data)) return;

    if (data === null) {
        data = Object.create(null);
    }

    // If the allowed values do not include <null>,
    // then the entry is marked as required
    const needed = !pattern.includes(null);

    // prepare rules from given objects
    const rules = pattern
        .filter((obj) => obj !== null)
        .flatMap((obj) => Object.entries(obj));

    // find the keys that are needed,
    // because their array of values do not include <null>
    const neededKeys = new Set(
        rules
            .filter((arr) => !arr[1].includes(null))
            .map((arr) => arr[0]),
    );

    // Iterate through all key-value pairs from `data`
    loop: for (const [key, value] of Object.entries(data)) {
        for (const [regex, array] of rules) {
            if (null !== key.match(regex)) {
                // Once we've seen the key,
                // we can remove it from `neededKeys`
                neededKeys.delete(regex);

                path.push(key);
                validate(value, array, path);
                path.pop();

                continue loop;
            }
        }

        // We haven't found any entries
        // for this key so far, so it must be invalid
        throw new TypeError(INVALID_KEY(key, path));
    }

    // If the array isn't empty,
    // we haven't seen all the required keys
    if (needed && neededKeys.size) {
        throw new TypeError(MISSING_KEYS(neededKeys, path));
    }
};
