import Keycloak from "keycloak-js";

export const KEYCLOAK_URL = "http://localhost:8080";
export const KEYCLOAK_REALM = "react";
export const KEYCLOAK_CLIENT_ID = "react-client";

const keycloak = new Keycloak({
  url: KEYCLOAK_URL,
  realm: KEYCLOAK_REALM,
  clientId: KEYCLOAK_CLIENT_ID,
});

export default keycloak;
