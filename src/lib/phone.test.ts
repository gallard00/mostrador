import { expect, test } from "vitest";

import { parsePhone } from "@/lib/phone";

test.each([
  ["11 5555-5555", "1155555555"],
  ["+54 9 11 5555-5555", "1155555555"],
  ["54 11 5555 5555", "1155555555"],
  ["011 15 5555-5555", "1155555555"],
  ["0351 15 555-5555", "3515555555"],
  ["(2966) 15-55-5555", "2966555555"],
])("%s son los números %s", (text, expected) => {
  expect(parsePhone(text)).toBe(expected);
});

test.each(["5555-5555", "15 5555-5555", "11 5555-55555", "preguntar", ""])(
  "a %j le falta el código de área o está mal",
  (text) => {
    expect(parsePhone(text)).toBeNull();
  },
);
