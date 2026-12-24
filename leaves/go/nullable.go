package input

// Nullable は、省略と null の両方を許す欄の値。Set が false なら欄が無く、Set が true で Value が nil なら null。
type Nullable[T any] struct {
	Set   bool
	Value *T
}
