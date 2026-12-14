def available(capacity, groups):
    paid = sum(size for state, size in groups if state == 'paid')
    return max(0, capacity - paid)
