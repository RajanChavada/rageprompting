def available(capacity, groups):
    reserved = sum(size for state, size in groups if state in ('paid', 'hold'))
    return max(0, capacity - reserved)
