import React from 'react';
import { Button, StyleSheet, Text, View } from 'react-native';
import { appL10n } from '@/core/i18n';
import { logger } from '@/core/monitoring/logger';

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    logger.error('Unhandled UI ErrorBoundary exception', error, {
      componentStack: info.componentStack,
    });
  }

  private handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <Text style={styles.title}>{appL10n.common.unexpectedErrorTitle}</Text>
          <Text style={styles.message}>{appL10n.common.unexpectedErrorMessage}</Text>
          <Button title={appL10n.common.retry} onPress={this.handleReset} />
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  message: {
    fontSize: 14,
    textAlign: 'center',
  },
});
