import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl
} from 'react-native';
import { mlService } from '../services/api';

const RestaurantDashboardScreen = ({ route, navigation }) => {
  const { restaurantId } = route.params;
  const [forecast, setForecast] = useState(null);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);

      // Cargar predicción de demanda
      const forecastResult = await mlService.getDemandForecast(restaurantId);
      if (forecastResult.success) {
        setForecast(forecastResult.data);
      }

      // Cargar insights
      const insightsResult = await mlService.getRestaurantInsights(restaurantId);
      if (insightsResult.success) {
        setInsights(insightsResult.data);
      }

    } catch (error) {
      console.error('Error cargando datos del dashboard:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  useEffect(() => {
    loadData();
  }, [restaurantId]);

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#FF6B6B" />
        <Text style={styles.loadingText}>Cargando análisis...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Predicción de Demanda */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Prediccion de Demanda</Text>

        {forecast?.forecasts?.map((day, index) => (
          <View key={index} style={[
            styles.forecastItem,
            day.isToday && styles.todayForecast
          ]}>
            <View style={styles.forecastHeader}>
              <Text style={styles.dayText}>{day.day}</Text>
              <Text style={styles.dateText}>
                {new Date(day.date).toLocaleDateString()}
              </Text>
            </View>

            <View style={styles.demandInfo}>
              <Text style={styles.demandText}>
                Pedidos estimados:
                <Text style={styles.demandNumber}> {day.predictedOrders}</Text>
              </Text>

              {day.isToday && (
                <View style={styles.todayBadge}>
                  <Text style={styles.todayBadgeText}>Hoy</Text>
                </View>
              )}
            </View>
          </View>
        ))}
      </View>

      {/* Análisis de Horas Pico */}
      {forecast?.peakHoursAnalysis && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Horas Pico</Text>

          {forecast.peakHoursAnalysis.peak_hours?.map((hour, index) => (
            <View key={index} style={styles.peakHourItem}>
              <Text style={styles.hourText}>
                {hour.hour}:00 - {hour.hour + 1}:00
              </Text>
              <View style={styles.peakHourBar}>
                <View
                  style={[
                    styles.peakHourFill,
                    { width: `${hour.percentage}%` }
                  ]}
                />
              </View>
              <Text style={styles.peakHourStats}>
                {hour.orders} pedidos ({hour.percentage}%)
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* Insights del Restaurante */}
      {insights?.insights && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Metricas Clave</Text>

          <View style={styles.metricsGrid}>
            <View style={styles.metricCard}>
              <Text style={styles.metricValue}>
                {insights.insights.totalOrders}
              </Text>
              <Text style={styles.metricLabel}>Pedidos Totales</Text>
            </View>

            <View style={styles.metricCard}>
              <Text style={styles.metricValue}>
                ${Math.round(insights.insights.totalRevenue).toLocaleString()}
              </Text>
              <Text style={styles.metricLabel}>Ingresos Totales</Text>
            </View>

            <View style={styles.metricCard}>
              <Text style={styles.metricValue}>
                ${Math.round(insights.insights.averageOrderValue)}
              </Text>
              <Text style={styles.metricLabel}>Ticket Promedio</Text>
            </View>
          </View>

          {/* Platillos Populares */}
          <Text style={styles.subsectionTitle}>Platillos Mas Populares</Text>
          {insights.insights.popularDishes?.map((dish, index) => (
            <View key={index} style={styles.popularDishItem}>
              <Text style={styles.dishName} numberOfLines={1}>
                {dish.dish?.name}
              </Text>
              <Text style={styles.dishOrders}>
                {dish.ordersCount} pedidos
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* Acciones Rápidas */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Acciones Rapidas</Text>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={onRefresh}
        >
          <Text style={styles.actionButtonText}>Actualizar Analisis</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
  },
  section: {
    backgroundColor: 'white',
    margin: 10,
    padding: 15,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  subsectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginTop: 15,
    marginBottom: 10,
  },
  forecastItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  todayForecast: {
    backgroundColor: '#FFF9C4',
    marginHorizontal: -10,
    paddingHorizontal: 10,
    borderRadius: 6,
  },
  forecastHeader: {
    flex: 1,
  },
  dayText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  dateText: {
    fontSize: 12,
    color: '#666',
  },
  demandInfo: {
    alignItems: 'flex-end',
  },
  demandText: {
    fontSize: 14,
    color: '#333',
  },
  demandNumber: {
    fontWeight: 'bold',
    color: '#FF6B6B',
  },
  todayBadge: {
    backgroundColor: '#FF6B6B',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 4,
  },
  todayBadgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  peakHourItem: {
    marginBottom: 10,
  },
  hourText: {
    fontSize: 14,
    color: '#333',
    marginBottom: 5,
  },
  peakHourBar: {
    height: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    marginBottom: 5,
  },
  peakHourFill: {
    height: '100%',
    backgroundColor: '#4CAF50',
    borderRadius: 4,
  },
  peakHourStats: {
    fontSize: 12,
    color: '#666',
  },
  metricsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  metricCard: {
    flex: 1,
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    marginHorizontal: 5,
  },
  metricValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  metricLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginTop: 4,
  },
  popularDishItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  dishName: {
    flex: 1,
    fontSize: 14,
    color: '#333',
  },
  dishOrders: {
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
  },
  actionButton: {
    backgroundColor: '#FF6B6B',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default RestaurantDashboardScreen;