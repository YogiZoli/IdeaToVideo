<script lang="ts">
  // The "where am I" line on Playlist, Create Playlist File (DECISIONS 204): the page loads it itself.
  import { onMount } from "svelte";
  import type { AppState } from "../api";
  import { playlistGuide } from "../api";
  import type { Guide } from "../nextStep";
  import PlaylistGuide from "./PlaylistGuide.svelte";

  let { app, goto }: { app: AppState; goto: (id: string) => void } = $props();
  let guide = $state<Guide | null>(null);
  onMount(async () => {
    guide = await playlistGuide(app.projectsDir).catch(() => null);
  });
</script>

<PlaylistGuide {guide} page="courses" {goto} />
