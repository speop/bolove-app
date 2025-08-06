import React, { useEffect, useState } from 'react';
import { ScrollView, Button, View } from 'react-native';
import { Layout, Text, useTheme } from '@ui-kitten/components';
import { getLogs, clearLogs } from '@/lib/logger';
import BackButton from '@/components/backButton';
import { useRouter } from 'expo-router';

export default function LoggerScreen() {
  const [logs, setLogs] = useState<string[]>([]);
  const theme = useTheme();
  const router = useRouter();

  const loadLogs = async () => {
    const storedLogs = await getLogs();
    setLogs(storedLogs);
  };

  useEffect(() => {
    loadLogs();
    const interval = setInterval(loadLogs, 1000); // Auto-refresh
    return () => clearInterval(interval);
  }, []);

  const handleClear = async () => {
    await clearLogs();
    setLogs([]);
  };

  // Color based on tag type
  const getTagColor = (tag: string): string => {
    switch (tag) {
      case '[ERROR]':
        return theme['color-danger-500'];
      case '[WARN]':
        return theme['color-warning-500'];
      case '[INFO]':
        return theme['color-info-500'];
      case '[LOG]':
        return theme['color-primary-500'];
      default:
        return theme['text-basic-color'];
    }
  };

  // Render a single log line with optional HTTP method
  const renderLogLine = (line: string, index: number) => {
    const tagMatch = line.match(/^\[(ERROR|WARN|INFO|LOG)]/);
    const tag = tagMatch ? tagMatch[0] : '';
    let message = tag ? line.replace(tag, '').trim() : line;

    const httpMatch = message.match(/\b(POST|GET|PUT|DELETE)\b/);
    const method = httpMatch ? httpMatch[0] : null;

    const parts = method ? message.split(new RegExp(`\\b${method}\\b`)) : [message];

    return (
        <View key={index} style={{ marginBottom: 4 }}>
          <Text style={{ fontSize: 12 }}>
            {tag && <Text style={{ color: getTagColor(tag), fontWeight: 'bold' }}>{tag} </Text>}
            <Text selectable>
              {parts[0]}
              {method && (
                  <Text
                      style={{
                        color: theme['text-hint-color'], // Muted color
                        fontSize: 11,
                      }}
                  >
                    {' '}{method}{' '}
                  </Text>
              )}
              {parts[1]}
            </Text>
          </Text>
        </View>
    );
  };

  return (
      <Layout style={{ padding: 16, flex: 1 }}>
        <BackButton onPress={() => router.replace('/background')} />
        <ScrollView style={{ marginBottom: 16 }}>
          {logs.map(renderLogLine)}
        </ScrollView>
        <Button title="Clear Logs" onPress={handleClear} />
      </Layout>
  );
}
