import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';

type Props = {
  dish: any;
  onEdit?: (d: any) => void;
  onDelete?: (id: string) => void;
  onPress?: () => void;
};

const DishCard = ({ dish, onEdit, onDelete, onPress }: Props) => {
  const initials = (dish?.name || '').substring(0, 1).toUpperCase();
  const imageUri = dish?.images && dish.images.length > 0 ? dish.images[0] : dish?.image;
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      {imageUri ? (
        <Image source={{ uri: imageUri }} style={styles.image} />
      ) : (
        <View style={styles.placeholder}>
          <Text style={styles.placeholderText}>{initials}</Text>
        </View>
      )}

      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>{dish?.name}</Text>
        {dish?.description ? <Text style={styles.desc} numberOfLines={2}>{dish.description}</Text> : null}
      </View>

      <View style={styles.right}>
        <View style={styles.priceBadge}>
          <Text style={styles.priceText}>${(dish?.price || 0).toFixed(2)}</Text>
        </View>
        {onEdit && (
          <TouchableOpacity onPress={() => onEdit(dish)} style={styles.smallBtn}>
            <Text style={styles.smallBtnText}>Editar</Text>
          </TouchableOpacity>
        )}
        {onDelete && (
          <TouchableOpacity onPress={() => onDelete(dish.id)} style={[styles.smallBtn, styles.deleteBtn]}>
            <Text style={styles.smallBtnText}>Eliminar</Text>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 12, borderRadius: 12, marginBottom: 10, elevation: 2 },
  image: { width: 72, height: 72, borderRadius: 8, marginRight: 12, backgroundColor: '#eee' },
  placeholder: { width: 72, height: 72, borderRadius: 8, marginRight: 12, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center' },
  placeholderText: { fontSize: 22, fontWeight: '700', color: '#64748b' },
  info: { flex: 1 },
  title: { fontSize: 16, fontWeight: '700', color: '#111827' },
  desc: { color: '#6b7280', marginTop: 4, fontSize: 12 },
  right: { alignItems: 'flex-end', marginLeft: 12 },
  priceBadge: { backgroundColor: '#eef2ff', paddingHorizontal: 8, paddingVertical: 6, borderRadius: 8 },
  priceText: { color: '#4f46e5', fontWeight: '700' },
  smallBtn: { marginTop: 8, backgroundColor: '#2b8aef', paddingHorizontal: 8, paddingVertical: 6, borderRadius: 8 },
  deleteBtn: { backgroundColor: '#ef4444' },
  smallBtnText: { color: '#fff', fontWeight: '600', fontSize: 12 },
});

export default DishCard;
