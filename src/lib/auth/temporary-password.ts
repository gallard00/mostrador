import { randomInt } from "node:crypto";

// Sin 0/o, 1/l/i: se dictan y se copian a mano desde un celular.
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
const GROUPS = 3;
const GROUP_LENGTH = 4;

/** Contraseña al azar fácil de tipear, por ejemplo "k7mq-x2np-9hda". */
export function generateTemporaryPassword() {
  return Array.from({ length: GROUPS }, randomGroup).join("-");
}

function randomGroup() {
  return Array.from({ length: GROUP_LENGTH }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
}
