int client_id = td_create_client_id();
// share the client_id with other threads, which will be able to send requests via td_send
const double WAIT_TIMEOUT = 10.0; // seconds
while (true) {
  const char *result = td_receive(WAIT_TIMEOUT);
  if (result) {
    // parse the result as a JSON object and process it as an incoming update or the answer to a previously sent request
  }
}
void *client = td_json_client_create();
// somehow share the client with other threads, which will be able to send requests via td_json_client_send
const double WAIT_TIMEOUT = 10.0; // seconds
int is_closed = 0;  // should be set to 1, when updateAuthorizationState with authorizationStateClosed is received
while (!is_closed) {
  const char *result = td_json_client_receive(client, WAIT_TIMEOUT);
  if (result) {
    // parse the result as JSON object and process it as an incoming update or an answer to a previously sent request
  }
}
td_json_client_destroy(client);
