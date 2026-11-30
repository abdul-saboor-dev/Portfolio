import { useSyncExternalStore } from 'react';

const emptySubscribe = () => () => {};

function EducationSection({ records, indicator = 'Education' }) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  if (!mounted || records.length === 0) return null;

  return (
    <section
      id="education"
      className="education-stage"
      aria-labelledby="education-section-label"
      aria-hidden="true"
      inert
    >
      <div className="education-stage__content">
        <h2 id="education-section-label" className="education-stage__label">
          <span data-cms-edit="siteSettings|siteSettings|sectionIndicators.education">
            {indicator}
          </span>
        </h2>

        <div className="education-stage__viewport">
          <ol className="education-stage__track" data-education-track>
            {records.map((record, index) => {
              const titleId = `education-record-${index}`;
              const details = [
                record.status,
                record.academicYearLabel,
                record.educationStage,
              ].filter(Boolean);

              return (
                <li
                  className="education-record"
                  data-education-record
                  data-record-id={record._id}
                  data-record-index={index}
                  key={record._id}
                >
                  <article aria-labelledby={titleId}>
                    <p className="education-record__period">
                      <span data-cms-edit={`education|${record._id}|startYear`}>
                        {record.startYear}
                      </span>
                      <span className="education-record__period-join">to</span>
                      <span data-cms-edit={`education|${record._id}|endYear`}>
                        {record.endYear}
                      </span>
                    </p>

                    <div className="education-record__body">
                      <h3
                        id={titleId}
                        data-cms-edit={`education|${record._id}|institution`}
                      >
                        {record.institutionLogoUrl ? (
                          <img
                            className="education-record__logo"
                            src={record.institutionLogoUrl}
                            alt=""
                            data-cms-edit={`education|${record._id}|institutionLogo`}
                          />
                        ) : null}
                        {record.institution}
                      </h3>
                      <p
                        className="education-record__qualification"
                        data-cms-edit={`education|${record._id}|qualification`}
                      >
                        {record.qualification}
                      </p>
                      {details.length > 0 ? (
                        <p className="education-record__meta">
                          {details.map((detail) => (
                            <span
                              key={detail}
                              data-cms-edit={`education|${record._id}|${detail === record.status ? 'status' : detail === record.academicYearLabel ? 'academicYearLabel' : 'educationStage'}`}
                            >
                              {detail}
                            </span>
                          ))}
                        </p>
                      ) : null}
                      <p
                        className="education-record__description"
                        data-cms-edit={`education|${record._id}|description`}
                      >
                        {record.description}
                      </p>
                    </div>
                  </article>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

export default EducationSection;
