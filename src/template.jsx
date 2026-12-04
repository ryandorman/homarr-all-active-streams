<Stack gap="sm" p="sm" h="100%" style={{ minWidth: 0, minHeight: 0 }}>
  <Group justify="space-between" wrap="nowrap" gap="xs">
    <Group gap="xs" wrap="nowrap" style={{ minWidth: 0 }}>
      <ThemeIcon color="teal" variant="light" radius="xl" size="lg"><Icon name="broadcast" size={20} /></ThemeIcon>
      <Stack gap={0} style={{ minWidth: 0 }}>
        <Text size="xs" c="dimmed" tt="uppercase" fw={700}>{options.title || "Dispatcharr"}</Text>
        {status.live?.ok !== false && !status.live?.loading && <Text size="sm" fw={600}>{(data.live?.channels ?? []).length} {(data.live?.channels ?? []).length === 1 ? "channel" : "channels"} · {(data.live?.channels ?? []).reduce((sum, channel) => sum + (typeof channel.client_count === "number" ? channel.client_count : 0), 0)} viewers</Text>}
      </Stack>
    </Group>
    <RefreshButton requestId="live" label="Refresh active channels" size="xs" />
  </Group>
  {status.live?.loading && <Stack gap="xs"><Skeleton height={72} radius="md" /><Skeleton height={72} radius="md" /></Stack>}
  {status.live?.ok === false && <Alert color="red" title="Dispatcharr unavailable">{status.live?.status === 401 || status.live?.status === 403 ? "Dispatcharr rejected the API key. Use a key that belongs to an admin user." : (status.live?.error || "Check the Dispatcharr URL and API key, then refresh.")}</Alert>}
  {!status.live?.loading && status.live?.ok !== false && (data.live?.channels ?? []).length === 0 && <Center style={{ flex: 1 }}><Stack gap={4} align="center"><Icon name="player-pause" size={28} /><Text size="sm" c="dimmed">Nothing is playing right now</Text></Stack></Center>}
  {!status.live?.loading && status.live?.ok !== false && (data.live?.channels ?? []).length > 0 && <ScrollArea style={{ flex: 1, minHeight: 0 }} type="auto"><Stack gap="xs">
    {(data.live?.channels ?? []).map((channel) => <Paper key={channel.channel_id} withBorder radius="md" p="xs">
      <Stack gap={6}>
        <Group justify="space-between" wrap="nowrap" align="flex-start" gap="xs">
          <Group wrap="nowrap" gap="sm" style={{ minWidth: 0 }}>
            {!options.dispatcharrUrl && <Avatar radius="sm" size="md" color="teal"><Icon name="device-tv" size={18} /></Avatar>}
            {options.dispatcharrUrl && typeof channel.logo_id === "number" && <Avatar src={options.dispatcharrUrl.replace(/\/$/, "") + "/api/channels/logos/" + channel.logo_id + "/cache"} alt={channel.channel_name || "Channel logo"} radius="sm" size="md" color="teal" styles={{ image: { objectFit: "contain" } }}><Icon name="device-tv" size={18} /></Avatar>}
            {options.dispatcharrUrl && typeof channel.logo_id !== "number" && <SubFetch requestId="channelInfo" params={{ uuid: String(channel.channel_id) }} fallback={<Avatar radius="sm" size="md" color="teal"><Icon name="device-tv" size={18} /></Avatar>} errorMessage="Logo lookup failed">{(result) => Array.isArray(result) && typeof result[0]?.logo_id === "number" ? <Avatar src={options.dispatcharrUrl.replace(/\/$/, "") + "/api/channels/logos/" + result[0].logo_id + "/cache"} alt={channel.channel_name || "Channel logo"} radius="sm" size="md" color="teal" styles={{ image: { objectFit: "contain" } }}><Icon name="device-tv" size={18} /></Avatar> : <Avatar radius="sm" size="md" color="teal"><Icon name="device-tv" size={18} /></Avatar>}</SubFetch>}
            <Stack gap={0} style={{ minWidth: 0 }}>
              <Text fw={700} size="sm" lineClamp={1}>{channel.channel_name || "Channel " + String(channel.channel_id ?? "").slice(0, 8)}</Text>
              {channel.stream_name && <Text size="xs" c="dimmed" lineClamp={1}>{channel.stream_name}</Text>}
            </Stack>
          </Group>
          <Group gap={4} wrap="nowrap">
            {channel.healthy === false && <Badge size="xs" color="orange" variant="light">Unhealthy</Badge>}
            <Badge size="xs" variant="light" color={channel.state === "active" ? "teal" : channel.state === "error" ? "red" : channel.state === "stopping" || channel.state === "stopped" ? "gray" : "yellow"}>{String(channel.state || "unknown").replaceAll("_", " ")}</Badge>
          </Group>
        </Group>
        {options.showProgram && <SubFetch requestId="currentProgram" params={{ uuid: String(channel.channel_id) }} refreshInterval={60} fallback={<Skeleton height={14} width="60%" radius="sm" />} errorMessage="Program guide unavailable">{(programs) => Array.isArray(programs) && programs[0]?.title ? <Stack gap={4}>
          <Group gap={6} wrap="nowrap" style={{ minWidth: 0 }}>
            <Icon name="list-details" size={14} />
            <Text size="xs" fw={600} lineClamp={1} style={{ minWidth: 0, flex: 1 }}>{programs[0].title}{(programs[0].season != null && programs[0].episode != null) || programs[0].sub_title ? <Text span c="dimmed" fw={400}>{" · " + (programs[0].season != null && programs[0].episode != null ? "S" + programs[0].season + " · E" + programs[0].episode + (programs[0].sub_title ? " · " : "") : "") + (programs[0].sub_title || "")}</Text> : null}</Text>
            {programs[0].is_live && <Badge size="xs" color="red" variant="light">Live</Badge>}
            {programs[0].is_new && <Badge size="xs" color="blue" variant="light">New</Badge>}
          </Group>
          {Date.getTime(programs[0].end_time) > Date.getTime(programs[0].start_time) && <Group gap="xs" wrap="nowrap">
            <Progress size="xs" color="teal" value={Math.min(100, Math.max(0, (Date.now() - Date.getTime(programs[0].start_time)) / (Date.getTime(programs[0].end_time) - Date.getTime(programs[0].start_time)) * 100))} style={{ flex: 1 }} />
            <Group gap={4} wrap="nowrap"><Icon name="clock" size={14} /><Text size="xs" style={{ whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{Math.max(0, Math.ceil((Date.getTime(programs[0].end_time) - Date.now()) / 60000)) + "m left"}</Text></Group>
          </Group>}
        </Stack> : null}</SubFetch>}
        <Group gap={4}>
          {channel.resolution && <Badge size="xs" variant="outline" color="gray">{channel.resolution}</Badge>}
          {typeof channel.source_fps === "number" && <Badge size="xs" variant="outline" color="gray">{channel.source_fps.toLocaleString("en-US", { maximumFractionDigits: 2 })} fps</Badge>}
          {channel.video_codec && <Badge size="xs" variant="outline" color="gray" tt="uppercase">{channel.video_codec}</Badge>}
          {channel.audio_codec && <Badge size="xs" variant="outline" color="gray" tt="uppercase">{channel.audio_codec}{channel.audio_channels ? " " + channel.audio_channels : ""}</Badge>}
          {channel.avg_bitrate && <Badge size="xs" variant="outline" color="blue">{channel.avg_bitrate}</Badge>}
          {typeof channel.ffmpeg_speed === "number" && <Badge size="xs" variant="outline" color={channel.ffmpeg_speed < 0.98 ? "orange" : "gray"}>{channel.ffmpeg_speed.toLocaleString("en-US", { maximumFractionDigits: 2 })}x</Badge>}
        </Group>
        <Group gap="md" wrap="wrap">
          <Group gap={4} wrap="nowrap"><Icon name="users" size={14} /><Text size="xs">{typeof channel.client_count === "number" ? channel.client_count : "—"} {channel.client_count === 1 ? "viewer" : "viewers"}</Text></Group>
          <Group gap={4} wrap="nowrap"><Icon name="history" size={14} /><Text size="xs" style={{ fontVariantNumeric: "tabular-nums" }}>{typeof channel.uptime === "number" && channel.uptime > 0 ? (channel.uptime >= 3600 ? Math.floor(channel.uptime / 3600) + "h " : "") + String(Math.floor((channel.uptime % 3600) / 60)).padStart(channel.uptime >= 3600 ? 2 : 1, "0") + "m " + String(Math.floor(channel.uptime % 60)).padStart(2, "0") + "s" : "—"}</Text></Group>
          {typeof channel.total_bytes === "number" && <Group gap={4} wrap="nowrap"><Icon name="download" size={14} /><Text size="xs" style={{ fontVariantNumeric: "tabular-nums" }}>{channel.total_bytes >= 1073741824 ? (channel.total_bytes / 1073741824).toFixed(2) + " GiB" : (channel.total_bytes / 1048576).toFixed(1) + " MiB"}</Text></Group>}
        </Group>
        {options.showClients && (channel.clients ?? []).length > 0 && <Stack gap={2} pl="xs" style={{ borderLeft: "2px solid var(--mantine-color-default-border)" }}>
          {(channel.clients ?? []).map((client) => <Group key={client.client_id} gap={6} wrap="nowrap" style={{ minWidth: 0 }}>
            <Text size="xs" fw={600} style={{ whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{client.ip_address || "Unknown IP"}</Text>
            <Text size="xs" c="dimmed" lineClamp={1} style={{ minWidth: 0 }}>{client.user_agent || "Unknown client"}</Text>
          </Group>)}
          {typeof channel.client_count === "number" && channel.client_count > (channel.clients ?? []).length && <Text size="xs" c="dimmed">+{channel.client_count - (channel.clients ?? []).length} more not listed by Dispatcharr</Text>}
        </Stack>}
        {options.showStopButton && <Group justify="flex-end"><ActionButton requestId="stopChannel" params={{ channel_id: String(channel.channel_id) }} label={"Stop " + (channel.channel_name || "channel")} icon="power" color="red" variant="light" size="compact-xs" successMessage="Channel stopped">Stop</ActionButton></Group>}
      </Stack>
    </Paper>)}
  </Stack></ScrollArea>}
</Stack>
