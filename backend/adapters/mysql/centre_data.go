package mysql

import (
	"context"

	"omniscience/domain"
)

type CentreDataService struct {
	stores *domain.Stores
}

func NewCentreDataService(stores *domain.Stores) *CentreDataService {
	return &CentreDataService{stores: stores}
}

func (s *CentreDataService) FindCentreData(ctx context.Context, centreID string) (*domain.CentreData, error) {
	centre, err := s.stores.Centres.Find(ctx, domain.Organisation, centreID)
	if err != nil {
		return nil, err
	}
	data := &domain.CentreData{Centre: centre}
	loaders := []func() error{
		load(ctx, s.stores.Courses, centreID, &data.Courses),
		load(ctx, s.stores.Rooms, centreID, &data.Rooms),
		load(ctx, s.stores.Classes, centreID, &data.Classes),
		load(ctx, s.stores.Students, centreID, &data.Students),
		load(ctx, s.stores.Expenses, centreID, &data.Expenses),
		load(ctx, s.stores.StudentEnrollments, centreID, &data.StudentEnrollments),
		load(ctx, s.stores.AttendanceMarks, centreID, &data.AttendanceMarks),
		load(ctx, s.stores.GradeEntries, centreID, &data.GradeEntries),
		load(ctx, s.stores.PaidCharges, centreID, &data.PaidCharges),
		load(ctx, s.stores.ChargeReceipts, centreID, &data.ChargeReceipts),
		load(ctx, s.stores.WaivedCharges, centreID, &data.WaivedCharges),
		load(ctx, s.stores.PaymentReversals, centreID, &data.PaymentReversals),
		load(ctx, s.stores.ClassCancellations, centreID, &data.ClassCancellations),
	}
	for _, loader := range loaders {
		if err := loader(); err != nil {
			return nil, err
		}
	}
	return data, nil
}

func load[T any](ctx context.Context, store domain.Store[T], centreID string, out *[]*T) func() error {
	return func() error {
		items, _, err := store.List(ctx, centreID, domain.All)
		*out = items
		return err
	}
}
