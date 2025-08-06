// components/MessageList.tsx
import React, { useRef, useEffect } from 'react';
import { FlatList, View, StyleSheet } from 'react-native';
import { Text } from '@ui-kitten/components';
import { MessageDto } from '@/dto/messageDto';

interface MessageListProps {
  messages: MessageDto[];
  myId: string;
}

export const MessageListComponent = ({ messages, myId } :MessageListProps) => {
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (flatListRef.current) {
      flatListRef.current.scrollToEnd({animated: true});
    }
  }, [messages]);

  return (
      <FlatList
          style={styles.messageList}
          data={messages}
          ref={flatListRef}
          onContentSizeChange={() => {
            if (flatListRef.current) {
              flatListRef.current.scrollToEnd({ animated: true });
            }
          }}
          keyExtractor={(_, index) => index.toString()}
          renderItem={({ item }) => {
            const timestamp = new Date(item.sentAt); // ISO UTC string → Date
            const formattedDate = `${timestamp.toLocaleDateString()} ${timestamp.toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}`;

            return (
                <View
                    style={[
                      styles.messageBubble,
                      item.senderId === myId ? styles.myMessage : styles.otherMessage,
                    ]}
                >
                  <Text
                      style={[
                        styles.timestamp,
                        item.senderId === myId ? styles.alignRight : styles.alignLeft,
                      ]}
                  >
                    {formattedDate}
                  </Text>
                  <Text style={styles.messageText}>{item.text}</Text>
                </View>
            );
          }}
      />
  )
}


const styles = StyleSheet.create({
  messageList: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  messageBubble: {
    padding: 10,
    borderRadius: 8,
    marginVertical: 4,
    maxWidth: '80%',
  },
  myMessage: {
    backgroundColor: '#5A7684',
    alignSelf: 'flex-end',
  },
  otherMessage: {
    backgroundColor: '#817D8C',
    alignSelf: 'flex-start',
  },

  timestamp: {
    fontSize: 10,
    color: '#B4B8C2',
    marginBottom: 4,
    textAlign: 'right',
  },

  messageText: {
    fontSize: 14,
  },
  alignRight: {
    textAlign: 'right',
  },

  alignLeft: {
    textAlign: 'left',
  },
});
