import React from 'react';
import { Stack } from 'expo-router';
import { ApplicationProvider, Layout } from '@ui-kitten/components';
import * as eva from '@eva-design/eva';
import {ChatProvider} from "@/app/chatScreen";
import {SocketProvider} from "@/services/socketService";

export default function RootLayout() {
  return (
      <ApplicationProvider {...eva} theme={eva.light}>
          <SocketProvider>
              <ChatProvider>
                <Layout style={{ flex: 1 }}>
                  <Stack />
                </Layout>
              </ChatProvider>
          </SocketProvider>
      </ApplicationProvider>
  );
}
