<Stack gap="xs" p="xs" h="100%" style={{ minWidth: 0, minHeight: 0 }}>
  <Group justify="space-between" wrap="nowrap" gap="xs">
    <Group gap="xs" wrap="nowrap" style={{ minWidth: 0 }}>
      <ThemeIcon color="orange" variant="light" radius="xl" size="lg"><Icon name="player-play" size={20} /></ThemeIcon>
      <Stack gap={0} style={{ minWidth: 0 }}>
        <Text size="xs" c="dimmed" tt="uppercase" fw={700}>{options.title || "All Active Streams"}</Text>
        <Group gap={4}>
          {options.showPlex && <Badge size="xs" color="orange" variant="light" leftSection={<Image src="__PLEX_LOGO__" alt="" w={10} h={10} fit="contain" />}>{typeof data.activity?.response?.data?.stream_count === "number" || typeof data.activity?.response?.data?.stream_count === "string" ? data.activity.response.data.stream_count : "—"} Plex</Badge>}
          {options.showDispatcharr && <Badge size="xs" color="teal" variant="light" leftSection={<Image src="__DISPATCHARR_LOGO__" alt="" w={10} h={10} fit="contain" />}>{Array.isArray(data.live?.channels) ? data.live.channels.length : "—"} Dispatcharr</Badge>}
          {__PLEX_LIST__.length > 0 && <Badge size="xs" color="green" variant="light">{data.activity?.response?.data?.stream_count_direct_play ?? 0} Direct</Badge>}
          {__PLEX_LIST__.length > 0 && <Badge size="xs" color="blue" variant="light">{data.activity?.response?.data?.stream_count_direct_stream ?? 0} Stream</Badge>}
          {__PLEX_LIST__.length > 0 && <Badge size="xs" color="red" variant="light">{data.activity?.response?.data?.stream_count_transcode ?? 0} Transcode</Badge>}
        </Group>
      </Stack>
    </Group>
    <RefreshButton label="Refresh streams" size="xs" />
  </Group>

  {options.showPlex && status.activity?.ok === false && <Alert color="red" p={6} title="Tautulli unavailable">{status.activity?.error || "Check the Tautulli URL and API key, then refresh."}</Alert>}
  {options.showPlex && !status.activity?.loading && status.activity?.ok !== false && data.activity?.response?.result === "error" && <Alert color="red" p={6} title="Tautulli returned an error">{data.activity?.response?.message || "Check the Tautulli API key."}</Alert>}
  {options.showDispatcharr && status.live?.ok === false && <Alert color="red" p={6} title="Dispatcharr unavailable">{status.live?.status === 401 || status.live?.status === 403 ? "Dispatcharr rejected the API key. Use a key that belongs to an admin user." : (status.live?.error || "Check the Dispatcharr URL and API key, then refresh.")}</Alert>}

  <ScrollArea style={{ flex: 1, minHeight: 0 }} type="auto"><Stack gap="xs">
    {((options.showPlex && status.activity?.loading) || (options.showDispatcharr && status.live?.loading)) && <Skeleton height={72} radius="md" />}
    {!(options.showPlex && status.activity?.loading) && !(options.showDispatcharr && status.live?.loading) && __PLEX_LIST__.length + __LIVE_LIST__.length === 0 && <Text size="xs" c="dimmed">Nothing playing right now</Text>}
    {!(__COMPACT__) && __PLEX_LIST__.map((s) => __PLEX_CARD__)}
    {!(__COMPACT__) && __LIVE_LIST__.map((channel) => __LIVE_CARD__)}
    {(__COMPACT__) && <Accordion multiple variant="contained" radius="md" chevronPosition="right" keepMounted={false} styles={{ control: { paddingLeft: 8, paddingRight: 4 }, label: { paddingTop: 6, paddingBottom: 6 }, content: { paddingLeft: 8, paddingRight: 8, paddingBottom: 8, paddingTop: 0 } }}>
      {__PLEX_LIST__.map((s) => <Accordion.Item key={"plex-" + String(s.session_key ?? s.session_id)} value={"plex-" + String(s.session_key ?? s.session_id)}><Accordion.Control><Group gap="xs" wrap="nowrap" style={{ minWidth: 0 }}><Image src="__PLEX_LOGO__" alt="Plex" title="Plex stream" w={16} h={16} fit="contain" style={{ flexShrink: 0 }} /><Icon name={s.live == 1 ? "device-tv" : s.media_type === "track" ? "music" : "movie"} size={14} /><Text size="xs" fw={600} lineClamp={1} style={{ minWidth: 0, flex: 1 }}>{s.grandparent_title || s.title || "Unknown title"}{s.media_type === "episode" && s.parent_media_index !== undefined && s.parent_media_index !== "" ? <Text span c="dimmed" fw={400}>{" · S" + s.parent_media_index + "E" + s.media_index}</Text> : null}</Text>{s.transcode_decision === "transcode" && <Badge size="xs" variant="light" color="red">T</Badge>}<Text size="xs" c="dimmed" lineClamp={1} style={{ maxWidth: "35%" }}>{s.friendly_name || ""}</Text><Badge size="xs" variant="light" color={s.state === "playing" ? "green" : s.state === "paused" ? "gray" : "yellow"} style={{ flexShrink: 0 }}>{s.state === "playing" && s.duration > 0 ? [Math.max(0, Math.floor((s.duration - (s.view_offset || 0)) / 60000)), "m left"].join("") : s.state || "unknown"}</Badge></Group></Accordion.Control><Accordion.Panel>__PLEX_CARD_PANEL__</Accordion.Panel></Accordion.Item>)}
      {__LIVE_LIST__.map((channel) => <Accordion.Item key={"live-" + String(channel.channel_id)} value={"live-" + String(channel.channel_id)}><Accordion.Control><Group gap="xs" wrap="nowrap" style={{ minWidth: 0 }}><Image src="__DISPATCHARR_LOGO__" alt="Dispatcharr" title="Dispatcharr stream" w={16} h={16} fit="contain" style={{ flexShrink: 0 }} /><Icon name="broadcast" size={14} /><Text size="xs" fw={600} lineClamp={1} style={{ minWidth: 0, flex: 1 }}>{channel.channel_name || "Channel " + String(channel.channel_id ?? "").slice(0, 8)}</Text>{channel.healthy === false && <Badge size="xs" variant="light" color="red">!</Badge>}<Group gap={2} wrap="nowrap" style={{ flexShrink: 0 }}><Icon name="users" size={12} /><Text size="xs" c="dimmed">{typeof channel.client_count === "number" ? channel.client_count : "—"}</Text></Group><Badge size="xs" variant="light" color={channel.state === "active" ? "green" : channel.state === "error" ? "red" : channel.state === "stopping" || channel.state === "stopped" ? "gray" : "yellow"} style={{ flexShrink: 0 }}>{String(channel.state || "unknown").replaceAll("_", " ")}</Badge></Group></Accordion.Control><Accordion.Panel>__LIVE_CARD_PANEL__</Accordion.Panel></Accordion.Item>)}
    </Accordion>}
  </Stack></ScrollArea>
</Stack>
