import React, { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import {Layout, Text, useTheme, Button, Toggle} from '@ui-kitten/components';
import {logger, LOGGING_FLAG_KEY} from '@/lib/logger';
import BackButton from '@/components/backButton';
import { useRouter } from 'expo-router';
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function LoggerScreen() {
  const [logs, setLogs] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isEnabled, setIsEnabled] = useState(false);
  const theme = useTheme();
  const router = useRouter();


  const loadFlag = async () => {
    try {
      const value = await AsyncStorage.getItem(LOGGING_FLAG_KEY);
      setIsEnabled(value === 'true');
    } catch (err) {
      console.error('Failed to load logging flag', err);
    }
  };

  const toggleLogging = async () => {
    const newValue = !isEnabled;
    setIsEnabled(newValue);
    try {
      await AsyncStorage.setItem(LOGGING_FLAG_KEY, newValue ? 'true' : 'false');
    } catch (err) {
      console.error('Failed to update logging flag', err);
    }
  };

  const loadLogs = async () => {
    setIsLoading(true);
    const storedLogs = await logger.getLogs();
    setLogs(storedLogs);
    setIsLoading(false);
  };

  useEffect(() => {
    loadLogs();
    loadFlag();
    const interval = setInterval(loadLogs, 1000); // Auto-refresh
    return () => clearInterval(interval);
  }, []);

  const handleClear = async () => {
    await logger.clearLogs()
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
          <Text style={{ fontSize: 12 }} selectable>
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
      <Layout style={{ padding: 16, flex: 1}}>
        <Layout style={{flexDirection: "row"}}>
          <BackButton onPress={() => router.replace('/background')} />
          <Toggle status={isEnabled ? 'warning' : 'success'} checked={isEnabled} onChange={toggleLogging} >
            {isEnabled ? 'Excessive Logging: ON' : 'Excessive Logging: OFF'}
          </Toggle>
        </Layout>
        <ScrollView style={{ marginBottom: 16, flex: 1 }}>
          {isLoading ? (
              <Text category="h6" style={{ textAlign: 'center', marginTop: 16 }}>Loading…</Text>
          ) : (
              logs.map(renderLogLine)
          )}
        </ScrollView>
        <Button onPress={handleClear}>Clear Logs</Button>
      </Layout>
  );
}
