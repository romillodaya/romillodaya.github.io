import { Fragment } from 'react';
import { identity, type Publication } from '../content/profile';

export function PublicationAuthors({ publication }: { publication: Publication }) {
  const { authors, selfIndex, abbreviatedAuthors } = publication;

  return (
    <>
      {authors.map(({ initials, familyName }, index) => {
        const name = `${initials} ${familyName}`;

        return (
          <Fragment key={name}>
            {index > 0 && ', '}
            {index === selfIndex ? <strong>{name}</strong> : name}
          </Fragment>
        );
      })}
      {abbreviatedAuthors && <>, et al. (including <strong>{`${identity.givenName[0]}. ${identity.familyName}`}</strong>)</>}
    </>
  );
}
