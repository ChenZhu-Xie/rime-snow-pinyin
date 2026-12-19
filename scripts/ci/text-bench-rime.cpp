// The pinned Linux build exports rime_get_api(), whereas the Windows
// benchmark's Bun FFI client uses the legacy entry point names.
#include "rime_api.h"
extern "C" {
void RimeSetup(RimeTraits* t) { rime_get_api()->setup(t); }
void RimeInitialize(RimeTraits* t) { rime_get_api()->initialize(t); }
void RimeFinalize() { rime_get_api()->finalize(); }
Bool RimeStartMaintenance(Bool full) { return rime_get_api()->start_maintenance(full); }
void RimeJoinMaintenanceThread() { rime_get_api()->join_maintenance_thread(); }
RimeSessionId RimeCreateSession() { return rime_get_api()->create_session(); }
Bool RimeDestroySession(RimeSessionId s) { return rime_get_api()->destroy_session(s); }
Bool RimeProcessKey(RimeSessionId s, int key, int modifiers) { return rime_get_api()->process_key(s, key, modifiers); }
void RimeClearComposition(RimeSessionId s) { rime_get_api()->clear_composition(s); }
Bool RimeGetContext(RimeSessionId s, RimeContext* c) { return rime_get_api()->get_context(s, c); }
Bool RimeFreeContext(RimeContext* c) { return rime_get_api()->free_context(c); }
Bool RimeGetCommit(RimeSessionId s, RimeCommit* c) { return rime_get_api()->get_commit(s, c); }
void RimeFreeCommit(RimeCommit* c) { rime_get_api()->free_commit(c); }
Bool RimeSelectSchema(RimeSessionId s, const char* id) { return rime_get_api()->select_schema(s, id); }
void RimeSetOption(RimeSessionId s, const char* key, Bool value) { rime_get_api()->set_option(s, key, value); }
}
