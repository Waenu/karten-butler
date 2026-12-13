/**
 * Die Testversion läuft unter einer eigenen Adresse (/test/) mit eigener Datenbank.
 * Sie zeigt neue Funktionen, bevor sie in der normalen App sichtbar werden. Gebaut wird sie mit VITE_TEST=1.
 */
export const TESTVERSION: boolean = import.meta.env?.VITE_TEST === '1';
